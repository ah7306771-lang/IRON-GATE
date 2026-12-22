
/* ===== موديول المشاريع تحت التنفيذ (WIP) — Iron Gate =====
   شاشات: لوحة المشاريع، صرف على المشروع، حركات المشاريع، المشاريع وملفاتها (والموازنة الاختيارية)،
   شجرة البنود، تقرير التكلفة على البنود، تحليل البند على المشاريع.
   الصرف بيعمل قيد مرحّل + حركة مقابلة في العهد/الخزنة/البنك بنفس القيد، والإلغاء بيلغي الاتنين. */
var W={loaded:false,loading:null,projects:[],items:[],txns:[],accounts:[],ccs:[],safes:[],banks:[],custody:[],journals:[],periods:[],
  ui:{proj:"",dashProj:"",txF:{proj:"",item:"",pay:"",from:"",to:"",q:"",showCancel:false},rep:{proj:"",from:"",to:"",level:4,hideZero:true},itemsOpen:{},projTab:"info",editProj:null,spend:null}};
var WIP_ATT_CAT={license:"رخصة البناء",land:"عقد / ملكية الأرض",drawing:"رسومات هندسية",permit:"تصاريح وموافقات",contract:"عقود مقاولين",invoice:"فواتير ومستخلصات",photo:"صور الموقع",other:"أخرى"};
var WIP_ATT_MAX=5*1024*1024;
W.att={proj:"",list:[],loading:false,err:"",cat:"license",note:"",busy:false};W.attCounts={};
var WIP_PAY={custody:{l:"عهدة",i:"💼"},safe:{l:"خزنة",i:"🏦"},bank:{l:"بنك",i:"🏛"},account:{l:"حساب",i:"📒"},gl:{l:"قيد يومية",i:"🧾"}};
var WIP_KIND={development:"تطوير عقاري",own:"استخدام ذاتي",land:"أرض",other:"أخرى"};
var WIP_STATUS={active:"جاري",paused:"متوقف",completed:"مكتمل",closed:"مقفول",cancelled:"ملغي"};
var WIP_CT={land:"أرض",works:"أعمال",materials:"خامات",labor:"عمالة",equipment:"معدات",expenses:"مصروفات",finance:"تمويل"};
function wE(s){return typeof escapeHtml==="function"?escapeHtml(s):String(s??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]))}
function wN(n){return (Number(n)||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}
function wN0(n){return (Number(n)||0).toLocaleString("en-US",{maximumFractionDigits:0})}
function wShort(n){n=Number(n)||0;const a=Math.abs(n);if(a>=1e9)return (n/1e9).toFixed(2)+" مليار";if(a>=1e6)return (n/1e6).toFixed(2)+" مليون";if(a>=1e3)return (n/1e3).toFixed(1)+" ألف";return wN0(n)}
function wD(v){const s=typeof fmtD==="function"?fmtD(v):String(v||"").slice(0,10);return '<span class="wp-d" dir="ltr">'+s+'</span>'}
function wDt(v){return typeof fmtD==="function"?fmtD(v):String(v||"").slice(0,10)}
function wToday(){const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function wUser(){try{const u=typeof curU==="function"&&curU()||{};return u.name||u.username||""}catch(e){return""}}
function wCo(){return (typeof CUR_CO!=="undefined"&&CUR_CO&&CUR_CO!=="*")?String(CUR_CO):""}
function wConsol(){return typeof CUR_CO!=="undefined"&&CUR_CO==="*"}
function wCoName(c){let n="";try{n=typeof coName==="function"?String(coName(c)||""):""}catch(e){}return n&&n!==String(c)?n:"شركة "+String(c||"")}
function wCoTag(p){return wConsol()&&p&&p._co?'<span class="wp-tag">🏢 '+wE(wCoName(p._co))+'</span>':""}
function wNeedCo(){if(wCo())return true;wToast("اختار شركة محددة الأول — العرض المجمّع للقراءة بس","err");return false}
function wCan(a){a=a||"view";if(a!=="view"&&!wCo())return false;try{return typeof can==="function"?can("conProjects",a):true}catch(e){return true}}
function wToast(m,t){if(t==="ok")m=String(m).replace(/^✓\s*/,"");try{toast(m,t)}catch(e){console.log(m)}}
function wErr(e){return (e&&(e.message||e.error_description||e.details))||String(e)}
function wPct(a,b){return b>0?a/b*100:0}
function wPs(a,b){const v=wPct(a,b);return v>0&&v<0.1?"&lt;0.1%":v.toFixed(1)+"%"}

/* ---------- تحميل ---------- */
async function wipLoad(force){
  if(W.loaded&&!force&&W.co===wCo())return;
  if(W.loading&&!force)return W.loading;
  W.loading=(async()=>{
    const q=(t,sel,o)=>{let r=sb.from(t).select(sel||"*");if(o)r=r.order(o);return r};
    const R=await Promise.all([q("con_projects","id,company_id,data,updated_at"),q("con_cost_items","*","code"),q("con_project_txns","*","txn_date"),
      q("gl_accounts","id,company_id,account_code,account_name,parent_id,is_group,allow_posting,is_active","account_code"),q("gl_cost_centers","id,company_id,center_code,center_name,is_group,is_active","center_code"),
      q("safes","code,company_id,name,account_id,account_code,account_name","code"),q("banks","code,company_id,name,account_id,account_code,account_name,is_closed","code"),
      q("custody_accounts","id,company_id,code,owner_name,gl_account_id,gl_account_code,gl_account_name,is_active","code"),q("gl_journals","id,company_id,journal_code,journal_name,is_active","journal_code"),
      q("gl_periods","id,company_id,fiscal_year_id,start_date,end_date,status"),q("con_project_attachments","project_id,company_id"),
      q("purchase_invoices","id,company_id,invoice_no,doc_date,supplier_name,status,gl_entry_id,data"),q("con_inventory_links","*")]);
    const names=["projects","items","txns","accounts","ccs","safes","banks","custody","journals","periods","attRows","purs","invLinks"];
    const co=wCo();R.forEach((r,i)=>{if(r.error){console.warn("wip load",names[i],r.error);W[names[i]]=[];return}W[names[i]]=(r.data||[]).filter(x=>!co||!x.company_id||String(x.company_id)===co)});
    W.projects=(W.projects||[]).filter(r=>String(((r.data||{}).unit)||"")!=="con");
    W.co=co;W.attCounts={};(W.attRows||[]).forEach(x=>{W.attCounts[x.project_id]=(W.attCounts[x.project_id]||0)+1});W.attRows=[];W.att.proj="";
    W.projects=W.projects.map(r=>Object.assign({},r.data||{},{serverId:r.id,_co:r.company_id||"",_srvUpdatedAt:r.updated_at}));
    W.loaded=true;W.loading=null;
  })();
  wipSetLoad();
  return W.loading;
}
function wProj(id){return W.projects.find(p=>String(p.serverId)===String(id))}
function wItem(id){return W.items.find(x=>String(x.id)===String(id))}
function wItemByCode(c){return W.items.find(x=>x.code===c)}
function wAcc(id){return W.accounts.find(a=>String(a.id)===String(id))}
function wCC(id){return W.ccs.find(c=>String(c.id)===String(id))}
function wLeafAccs(){const par=new Set(W.accounts.filter(a=>a.is_active!==false).map(a=>String(a.parent_id)));return W.accounts.filter(a=>a.is_active!==false&&!a.is_group&&a.allow_posting!==false&&!par.has(String(a.id)))}
function wLeafItems(){return W.items.filter(x=>!x.is_group&&x.is_active!==false)}
function wLive(t){return t.status!=="cancelled"}
function wCounts(t){const s=String(t.status||"");return s!=="cancelled"&&s!=="settled"&&s!=="pending"}
function wIsAccr(t){return String(t.status||"")==="accrued"}
function wProjTxns(pid){return W.txns.filter(t=>wLive(t)&&String(t.status||"")!=="accrued"&&String(t.status||"")!=="settled"&&String(t.status||"")!=="pending"&&String(t.project_id)===String(pid))}
function wBudget(p,itemId){const b=(p&&p.itemBudgets)||{};return Number(b[itemId])||0}
function wBudgetTotal(p){const b=(p&&p.itemBudgets)||{};return Object.values(b).reduce((a,v)=>a+(Number(v)||0),0)+(Number(p&&p.generalBudget)||0)+(Number(p&&p.contingencyBudget)||0)}
function wIsLandItem(it){return it&&(it.cost_type==="land"||String(it.code).indexOf("33001")===0)}
/* تجميع حسب البند مع الآباء */
function wRollup(txns,budgetOf){
  const m={};const add=(code,f,v)=>{(m[code]=m[code]||{act:0,bud:0,ab:0,n:0})[f]+=v};
  const chain=code=>{const out=[code];let it=wItemByCode(code);while(it&&it.parent_code){out.push(it.parent_code);it=wItemByCode(it.parent_code)}return out};
  txns.forEach(t=>{const it=wItem(t.cost_item_id);const code=it?it.code:"__";const hasB=!!(budgetOf&&it&&(t.project_id&&wProj(t.project_id)?wBudget(wProj(t.project_id),it.id):budgetOf(it.id)));chain(code).forEach(c=>{add(c,"act",Number(t.amount)||0);add(c,"n",1);if(hasB)add(c,"ab",Number(t.amount)||0)})});
  if(budgetOf)wLeafItems().forEach(it=>{const b=budgetOf(it.id);if(b)chain(it.code).forEach(c=>add(c,"bud",b))});
  return m;
}
/* ===== [WIP-1] التكلفة الشاملة للمشروع: صرف مباشر + مستحق + مشتريات مرتبطة + مخزون مصروف ===== */
function wPurDoc(r,d){const items=Array.isArray(d.items)?d.items:[];let net=0;
  items.forEach(x=>{const q=Math.max(0,Number(x.qty)||0),p=Math.max(0,Number(x.unitPrice)||0),di=Math.min(100,Math.max(0,Number(x.discountPct)||0)),tr=Math.max(0,Number(x.taxPct)||0);const g=q*p,base=g-g*di/100,ex=tr>0?base/(1+tr/100):base;net+=ex});
  const chg=(Number(d.freight)||0)+(Number(d.otherCharges)||0);
  return {id:r.id,no:r.invoice_no||"",date:String(r.doc_date||d.date||"").slice(0,10),supplier:r.supplier_name||d.supplier||"",amount:Math.round((net+chg)*100)/100,gl:r.gl_entry_id||"",pid:String(d.projectId||"")}}
function wInvDoc(x){return {id:x.id,no:String(x.source_id||""),date:String((x.metadata&&x.metadata.movement_date)||"").slice(0,10),amount:Number(x.amount)||0,pid:String(x.project_id||"")}}
function wProjExtras(pid,from,to){
  const ok=d=>(!from||d>=from)&&(!to||d<=to);const ym=wToday().slice(0,7);
  const P=[],I=[],A=[];
  (W.purs||[]).forEach(r=>{if(String(r.status||"")!=="posted")return;const d=r.data||{};if(String(d.projectId||"")!==String(pid||""))return;const row=wPurDoc(r,d);if(!ok(row.date))return;P.push(row)});
  (W.invLinks||[]).forEach(x=>{if(!x||String(x.status||"")!=="posted")return;if(String(x.project_id||"")!==String(pid||""))return;const row=wInvDoc(x);if(!ok(row.date))return;I.push(row)});
  (W.txns||[]).forEach(t=>{if(String(t.status||"")!=="accrued")return;if(String(t.project_id||"")!==String(pid||""))return;const d=String(t.txn_date||"").slice(0,10);if(!ok(d))return;A.push({id:t.id,no:t.txn_no||"",date:d,amount:Number(t.amount)||0,party:t.party_name||"",item:t.cost_item_id||"",gl:""})});
  const sum=a=>a.reduce((s,x)=>s+(Number(x.amount)||0),0);
  const purTotal=sum(P),invTotal=sum(I),accTotal=sum(A);
  let last="",month=0;[].concat(P,I,A).forEach(x=>{const d=String(x.date||"");if(d>last)last=d;if(d.slice(0,7)===ym)month+=Number(x.amount)||0});
  return {pur:P,inv:I,acc:A,purTotal:purTotal,invTotal:invTotal,accTotal:accTotal,total:purTotal+invTotal+accTotal,n:P.length+I.length+A.length,last:last,month:month};
}

/* ===== [WIP-9] اعتماد الصرف قبل الترحيل ===== */
let WIP_SET={approveAbove:0,loaded:false};
function wipSetLoad(force){
  if(WIP_SET.loaded&&!force)return Promise.resolve(WIP_SET);
  return sb.from("con_integration_settings").select("data").eq("company_id",String(wCo()||"01")).eq("id","wip").limit(1).then(r=>{
    const row=(r&&!r.error&&(r.data||[])[0])||null;
    WIP_SET={approveAbove:Number((row&&row.data&&row.data.approveAbove)||0)||0,loaded:true};
    return WIP_SET;
  }).catch(()=>{WIP_SET={approveAbove:0,loaded:true};return WIP_SET});
}
function wipSetSave(v){
  const n=Math.max(0,Number(v)||0);
  return sb.from("con_integration_settings").upsert({id:"wip",company_id:String(wCo()||"01"),data:{approveAbove:n},updated_at:new Date().toISOString()},{onConflict:"company_id,id"}).then(r=>{
    if(r.error)throw r.error;WIP_SET={approveAbove:n,loaded:true};wToast("✓ اتحدث حد الاعتماد: "+wN(n),"ok");wipRefresh();
  }).catch(e=>wToast("تعذّر الحفظ: "+wErr(e),"err"));
}
function wipSetPrompt(){
  const cur=Number(WIP_SET.approveAbove)||0;
  wModal("⚙ اعتماد الصرف",`<div class="wp-alert info">أي صرف أكبر من الرقم ده محتاج اعتماد قبل الترحيل. صفر = مفيش اعتماد (الكل بيترحّل مباشرة).</div>
   <label class="wp-f"><span>حد الاعتماد</span><input class="wp-in" id="wipSetVal" inputmode="decimal" value="${cur||""}" placeholder="0.00"></label>`,
   `<button class="wp-btn pri" onclick="wipSetSave(document.getElementById('wipSetVal').value).then(()=>wCloseModal())">✓ حفظ</button><button class="wp-btn ghost" onclick="wCloseModal()">إلغاء</button>`);
}
async function wipSpendPending(S,p,it,amt){
  const CO=wCo();const txnNo=await wNextTxnNo();const desc=(S.desc||it.name).trim();
  const row={company_id:CO,project_id:p.serverId,txn_no:txnNo,txn_date:S.date,cost_item_id:it.id,amount:amt,description:desc,source:"manual",status:"pending",payment_type:S.pay,payment_ref:S.payRef||null,party_name:S.party||null};
  let ins=await sb.from("con_project_txns").insert(Object.assign({},row,{supplier_id:S.supplierId||null})).select("*").single();
  if(ins.error&&/supplier_id/i.test(String(ins.error.message||"")))ins=await sb.from("con_project_txns").insert(row).select("*").single();
  if(ins.error)throw ins.error;
  W.txns.push(ins.data);W.ui.spendLastProj=p.serverId;W.ui.spendLastPay=S.pay;
  wCloseModal();wToast("✓ اتحفظ طلب الصرف "+txnNo+" ومستني اعتماد","ok");wipRefresh();
}
async function wipApprove(id){
  const t=(W.txns||[]).find(x=>String(x.id)===String(id));if(!t)return;
  if(String(t.status||"")!=="pending")return wToast("الحركة دي مش بانتظار الاعتماد","err");
  if(!wCan("approve"))return wToast("لا تملك صلاحية الاعتماد","err");
  const p=wProj(t.project_id),it=wItem(t.cost_item_id);
  if(!p||!it)return wToast("المشروع أو البند غير موجود","err");
  if(String(p.status||"")==="closed")return wToast("المشروع مقفول","err");
  const S={project:t.project_id,item:t.cost_item_id,date:String(t.txn_date||"").slice(0,10),amount:String(Number(t.amount)||0),desc:t.description||"",pay:t.payment_type||"custody",payRef:t.payment_ref||"",ref:"",party:t.party_name||"",supplierId:t.supplier_id||"",journal:((W.journals.filter(j=>j.is_active!==false)[0])||{}).id||"",mode:"paid",accrualId:""};
  W.ui.spend=S;
  await wipSpendSave();
  const now=(W.txns||[]).find(x=>String(x.id)===String(t.id));
  if(now&&String(now.status||"")==="pending")return;
  try{const up=await sb.from("con_project_txns").update({status:"cancelled",description:String(t.description||"")+" — اتعتمد واتحول لحركة مدفوعة"}).eq("id",t.id).select("*").single();if(!up.error&&up.data)Object.assign(t,up.data)}catch(_){}
}
/* ===== [WIP-16/17] جدول المشاريع الكامل + طباعة/Excel ===== */
function wipPrintEl(elId,title){
  const el=document.getElementById(elId);if(!el)return wToast("مفيش جدول للطباعة","err");
  let t=el;if(el.tagName!=="TABLE"){const ts=Array.from(el.querySelectorAll("table"));if(!ts.length)return wToast("مفيش جدول للطباعة","err");ts.sort((a,b)=>b.rows.length-a.rows.length);t=ts[0]}
  const c=t.cloneNode(true);c.querySelectorAll(".no-print").forEach(x=>x.remove());
  const w=window.open("","_blank");if(!w)return wToast("المتصفح منع نافذة الطباعة","err");
  w.document.write('<!doctype html><html dir="rtl"><head><meta charset="utf-8"><title>'+wE(title||"طباعة")+'</title><style>body{font-family:Arial,Helvetica,sans-serif;padding:14px;color:#111}h3{margin:0 0 10px;font-size:16px}table{width:100%;border-collapse:collapse;font-size:11.5px}th{background:#1f4e79;color:#fff;padding:6px;text-align:right;border:1px solid #1f4e79}td{padding:5px 6px;border:1px solid #d7dde5}td.n,th.n{text-align:left;direction:ltr}tbody tr:nth-child(even) td{background:#f7f9fc}tfoot td{font-weight:800;background:#eef2f7}</style></head><body><h3>'+wE(title||"")+'</h3>'+c.outerHTML+'<script>setTimeout(function(){window.print()},260)<\/script></body></html>');
  w.document.close();
}
function wipXlsxEl(elId,title,fname){
  const el=document.getElementById(elId);if(!el)return wToast("مفيش جدول للتصدير","err");
  let t=el;if(el.tagName!=="TABLE"){const ts=Array.from(el.querySelectorAll("table"));if(!ts.length)return wToast("مفيش جدول للتصدير","err");ts.sort((a,b)=>b.rows.length-a.rows.length);t=ts[0]}
  const c=t.cloneNode(true);c.querySelectorAll(".no-print").forEach(x=>x.remove());
  if(typeof glRptXlsx!=="function")return wToast("مكتبة Excel غير محمّلة","err");
  glRptXlsx(title||"تقرير",c.outerHTML,fname||"report");
}
function wipCostTabBar(P){
  const t="التكلفة على البنود — "+String((P&&P.name)||"");
  const tq=JSON.stringify(t).replace(/"/g,"&quot;");
  const b1='<button class="wp-btn ghost" onclick="wipPrintEl(&quot;wpProjBody&quot;,'+tq+')">🖨 طباعة / PDF</button>';
  const b2='<button class="wp-btn ghost" onclick="wipXlsxEl(&quot;wpProjBody&quot;,&quot;التكلفة على البنود&quot;,&quot;تكلفة_البنود&quot;)">⬇ Excel</button>';
  return '<div class="no-print" style="display:flex;gap:6px;margin:0 0 8px;flex-wrap:wrap">'+b1+b2+'</div>';
}
function wPjF(){if(!W.ui.pjF)W.ui.pjF={q:"",st:"",kind:"",sort:"code",dir:1};return W.ui.pjF}
function wPjSet(k,v){const F=wPjF();F[k]=v;wipRefresh()}
function wPjSort(k){const F=wPjF();if(F.sort===k)F.dir=-F.dir;else{F.sort=k;F.dir=1}wipRefresh()}function wProjStats(p){
  const tx=wProjTxns(p.serverId);let total=0,land=0,last="",month=0;const ym=wToday().slice(0,7);
  tx.forEach(t=>{const a=Number(t.amount)||0;total+=a;if(wIsLandItem(wItem(t.cost_item_id)))land+=a;if(String(t.txn_date)>last)last=String(t.txn_date);if(String(t.txn_date).slice(0,7)===ym)month+=a});
  const ex=wProjExtras(p.serverId);
  const bud=wBudgetTotal(p);
  const accI=(ex.acc||[]).filter(x=>wItem(x.item));accI.forEach(x=>{if(wIsLandItem(wItem(x.item)))land+=x.amount});
  const roll=wRollup(tx.concat(accI.map(x=>({project_id:p.serverId,cost_item_id:x.item,amount:x.amount}))),id=>wBudget(p,id));
  const over=wLeafItems().filter(it=>{const r=roll[it.code];const b=wBudget(p,it.id);return b>0&&r&&r.act>b});
  const totalAll=total+ex.total;const ab=totalAll;
  return {tx:tx,total:totalAll,direct:total,extras:ex,land:land,dev:totalAll-land,last:(ex.last&&ex.last>last?ex.last:last),month:month+ex.month,bud:bud,ab:ab,roll:roll,over:over};
}

/* ---------- واجهة عامة ---------- */
function wipView(page){
  if(!wCan("view"))return typeof noAccessHtml==="function"?noAccessHtml():"<div class='wp-empty'>لا تملك صلاحية</div>";
  if(!W.loaded){wipLoad().then(()=>{if(String(currentPage).indexOf("wip")===0)wipRefresh()}).catch(e=>{const c=document.getElementById("content");if(c&&String(currentPage).indexOf("wip")===0)c.innerHTML='<div class="wp"><div class="wp-alert bad">تعذّر تحميل بيانات المشاريع: '+wE(wErr(e))+'</div></div>'});
    return '<div class="wp"><div class="wp-empty">⏳ جاري تحميل المشاريع تحت التنفيذ…</div></div>'}
  const f={wipDash:wipDashView,wipTxns:wipTxnsView,wipProjects:wipProjectsView,wipItems:wipItemsView,wipRepItems:wipRepItemsView,wipRepCross:wipRepCrossView,wipSpend:wipSpendPage,wipAlloc:wipAllocView,wipRepParty:wipRepPartyView,wipRepMonth:wipRepMonthView,wipRepPlan:wipRepPlanView}[page]||wipDashView;
  try{return '<div class="wp">'+(wConsol()?'<div class="wp-alert info">📊 عرض مجمّع لكل الشركات — للقراءة بس. علشان تصرف أو تعدّل أو ترفع مرفقات، ادخل على شركة محددة.</div>':"")+f()+'</div>'}catch(e){console.error(e);return '<div class="wp"><div class="wp-alert bad">خطأ في عرض الشاشة: '+wE(wErr(e))+'</div></div>'}
}
function wipAfter(page){if(page==="wipSpend"&&W.loaded&&wCo()&&!document.getElementById("wpModal"))setTimeout(()=>wipSpendOpen(),0)}
function wipRefresh(){const c=document.getElementById("content");if(!c||String(currentPage).indexOf("wip")!==0)return;const y=window.scrollY;c.innerHTML=wipView(currentPage);try{window.scrollTo(0,y)}catch(e){}}
async function wipReload(){await wipLoad(true);wipRefresh();wToast("✓ تم تحديث البيانات","ok")}
function wProjOpts(sel,all){return (all?`<option value="">${all}</option>`:"")+W.projects.filter(p=>p.status!=="cancelled").map(p=>`<option value="${wE(p.serverId)}" ${String(sel)===String(p.serverId)?"selected":""}>${wE((p.code||p.no||"")+" — "+(p.name||""))}</option>`).join("")}
function wItemOpts(sel,all,leafOnly){
  let h=all?`<option value="">${all}</option>`:"";
  W.items.filter(x=>x.is_active!==false).forEach(x=>{
    if(x.is_group){if(leafOnly&&x.level===1)h+=`<optgroup label="${wE(wCF(x.code)+" "+x.name)}"></optgroup>`;else if(!leafOnly)h+=`<option value="${wE(x.id)}" ${String(sel)===String(x.id)?"selected":""}>${"  ".repeat(x.level-1)}${wE(wCF(x.code)+" — "+x.name)}</option>`;return}
    h+=`<option value="${wE(x.id)}" ${String(sel)===String(x.id)?"selected":""}>${wE(wCF(x.code)+" — "+x.name)}</option>`});
  return h}
function wModal(title,body,foot,wide){wCloseModal();const b=document.createElement("div");b.className="wp-modal-bg wp";b.id="wpModal";
  b.innerHTML=`<div class="wp-modal ${wide?"wide":""}" role="dialog" aria-modal="true"><div class="mh"><h3>${title}</h3><button class="x" type="button" onclick="wCloseModal()" aria-label="إغلاق">×</button></div><div class="mb">${body}</div>${foot?`<div class="mf">${foot}</div>`:""}</div>`;
  b.addEventListener("mousedown",e=>{if(e.target===b)wCloseModal()});document.body.appendChild(b);return b}
function wCloseModal(){const m=document.getElementById("wpModal");if(m)m.remove()}
async function wConfirm(msg,o){o=o||{};if(typeof _igDialog==="function"){try{const r=await _igDialog({title:o.title||"تأكيد",msg:msg,ok:o.ok||"تأكيد",cancel:"رجوع",danger:!!o.danger});return r===true||r==="ok"||(r&&r.ok)}catch(e){}}return window.confirm(msg)}

/* ---------- لوحة المشاريع ---------- */
function wipDashView(){
  const pid=W.ui.dashProj;if(pid&&wProj(pid))return wipProjDash(wProj(pid));
  const ps=W.projects.filter(p=>p.status!=="cancelled");const st=ps.map(p=>({p,s:wProjStats(p)}));
  const tot=st.reduce((a,x)=>a+x.s.total,0),land=st.reduce((a,x)=>a+x.s.land,0),month=st.reduce((a,x)=>a+x.s.month,0),bud=st.reduce((a,x)=>a+x.s.bud,0),over=st.reduce((a,x)=>a+x.s.over.length,0);
  const allTx=W.txns.filter(t=>wCounts(t)&&W.projects.some(p=>String(p.serverId)===String(t.project_id)&&p.status!=="cancelled"));
  const byG=wRollup(allTx);const groups=W.items.filter(x=>x.level===1).map(g=>({g,v:(byG[g.code]||{}).act||0})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v);
  const devGroups=groups.filter(x=>x.g.code!=="01");const devMax=Math.max(1,...devGroups.map(x=>x.v));
  return `<div class="wp-head"><h2>🏗 لوحة المشاريع تحت التنفيذ</h2><span class="sp"></span>
    ${wCan("add")?'<button class="wp-btn gold" onclick="wipSpendOpen()">➕ صرف على مشروع</button>':""}<button class="wp-btn ghost" onclick="go('wipRepItems')">📊 تقرير البنود</button><button class="wp-btn ghost" onclick="wipReload()">↻</button>
    <div class="sub">كل الأرقام من حركات المشاريع المرحّلة، ومربوطة بقيودها في الحسابات العامة.</div></div>
  <div class="wp-kpis">
    <div class="wp-kpi" style="--k:#1f4e79"><div class="l">إجمالي تكلفة المشاريع</div><div class="v">${wN0(tot)}</div><div class="h">${wShort(tot)} جنيه — ${ps.length} مشروع</div></div>
    <div class="wp-kpi" style="--k:#c99724"><div class="l">منها تكلفة الأراضي</div><div class="v">${wN0(land)}</div><div class="h">${wPct(land,tot).toFixed(1)}% من الإجمالي</div></div>
    <div class="wp-kpi" style="--k:#2e75b6"><div class="l">تكلفة التطوير (بدون أرض)</div><div class="v">${wN0(tot-land)}</div><div class="h">${allTx.length} حركة</div></div>
    <div class="wp-kpi" style="--k:#1f7a4c"><div class="l">مصروف الشهر الحالي</div><div class="v">${wN0(month)}</div><div class="h">${wToday().slice(5,7)}/${wToday().slice(0,4)}</div></div>
    <div class="wp-kpi" style="--k:${over?"#c0392b":"#98a2b3"}"><div class="l">الموازنة / تنبيهات</div><div class="v">${bud?wN0(bud):"—"}</div><div class="h">${bud?(()=>{const ov=ps.map(p=>({p,s2:wProjStats(p)})).filter(x=>(Number(x.s2.bud)||0)>0&&(Number(x.s2.total)||0)>(Number(x.s2.bud)||0)).map(x=>({code:x.p.code||x.p.no||"",pct:(Number(x.s2.total)||0)/(Number(x.s2.bud)||1)*100}));return ov.length?ov.map(x=>x.code+" تعدّى الموازنة ("+x.pct.toFixed(1)+"%)").join(" — "):(over?over+" بند تعدّى الموازنة (على مستوى البند)":"كل البنود في حدود الموازنة")})():"لا توجد موازنة (اختيارية)"}</div></div>
  </div>
  ${(()=>{const soon=[];const t0=new Date(wToday()).getTime();(W.projects||[]).forEach(p=>{if(p.status==="cancelled"||p.status==="closed")return;const d=String(p.licenseExpiry||"").slice(0,10);if(!d)return;const diff=Math.round((new Date(d).getTime()-t0)/86400000);if(diff<=60)soon.push({p:p,d:d,diff:diff})});if(!soon.length)return "";
    return `<div class="wp-alert ${soon.some(x=>x.diff<0)?"bad":""}">🪪 رخص المشاريع: ${soon.sort((a,b)=>a.diff-b.diff).map(x=>`${wE((x.p.code||"")+" "+(x.p.name||""))} — ${x.diff<0?"منتهية من "+(-x.diff)+" يوم":"باقي "+x.diff+" يوم"} (${wD(x.d)})`).join(" · ")}</div>`})()}
  <div class="wp-pcards">${st.map(({p,s})=>{const pct=s.bud?wPct(s.ab,s.bud):0;return `<div class="wp-pc" onclick="wipDashOpen('${p.serverId}')">
     <div class="top"><span class="code">${wE(p.code||p.no||"")}</span><span class="wp-tag ${p.status==="active"?"ok":""}">${wE(WIP_STATUS[p.status]||p.status||"")}</span>${wCoTag(p)}<span style="flex:1"></span>${s.over.length?`<span class="wp-tag bad">⚠ ${s.over.length} بند</span>`:""}</div>
     <div class="nm">${wE(p.name||"")}</div>
     <div class="big">${wN0(s.total)}</div>
     <div class="row"><span>الأرض</span><b>${wN0(s.land)}</b></div>
     <div class="row"><span>التطوير</span><b>${wN0(s.dev)}</b></div>
     <div class="row"><span>آخر حركة</span><b>${s.last?wD(s.last):"—"}</b></div>
     ${s.bud?`<div class="wp-bar"><i class="${pct>100?"over":""}" style="width:${Math.min(100,pct)}%"></i></div><div class="row"><span>من الموازنة</span><b>${pct.toFixed(1)}%</b></div>`:`<div class="row"><span>الموازنة</span><b>—</b></div>`}
    </div>`}).join("")||'<div class="wp-card wp-empty">لا توجد مشاريع بعد — أضف مشروع من «المشاريع»</div>'}</div>
  <div class="wp-grid2">
   <div class="wp-card"><h3>تكلفة التطوير حسب المجموعة الرئيسية <span class="sp"></span><span class="wp-tag">بدون الأرض</span></h3>
     ${devGroups.map(x=>`<div class="wp-hb"><span class="t">${wE(wCF(x.g.code)+" "+x.g.name)}</span><span class="b"><i style="width:${x.v/devMax*100}%"></i></span><span class="n">${wN0(x.v)}</span></div>`).join("")||'<div class="wp-empty">لا توجد مصروفات تطوير بعد</div>'}</div>
   <div class="wp-card"><h3>آخر الحركات <span class="sp"></span><a class="wp-link" onclick="go('wipTxns')">الكل</a></h3>${wRecent(allTx,7)}</div>
  </div>`;
}
function wipDashOpen(id){W.ui.dashProj=id||"";if(currentPage!=="wipDash")go("wipDash");else wipRefresh()}
function wRecent(tx,n){const r=tx.slice().sort((a,b)=>String(b.txn_date).localeCompare(String(a.txn_date))||String(b.txn_no).localeCompare(String(a.txn_no))).slice(0,n);
  if(!r.length)return '<div class="wp-empty">لا توجد حركات</div>';
  return `<div class="wp-tw"><table class="wp-t"><thead><tr><th>التاريخ</th><th>البند</th><th>السداد</th><th class="n">المبلغ</th></tr></thead><tbody>${r.map(t=>{const it=wItem(t.cost_item_id);const pt=WIP_PAY[t.payment_type]||WIP_PAY.gl;return `<tr><td class="wp-dt">${wD(t.txn_date)}</td><td>${wE(it?it.name:"—")}<div style="font-size:11px;color:#6b7686">${wE((t.description||"").slice(0,60))}</div></td><td><span class="wp-tag">${pt.i} ${pt.l}</span></td><td class="n"><a class="wp-link" onclick="wipTxnOpen('${t.id}')">${wN(t.amount)}</a></td></tr>`}).join("")}</tbody></table></div>`}
function wipProjDash(p){
  const s=wProjStats(p);const tx=s.tx;
  const groups=W.items.filter(x=>x.level===1).map(g=>({g,r:s.roll[g.code]||{act:0,bud:0}})).filter(x=>x.r.act||x.r.bud);
  const devG=groups.filter(x=>x.g.code!=="01");const mx=Math.max(1,...devG.map(x=>Math.max(x.r.act,x.r.bud)));
  const months=[];const d0=new Date();for(let i=11;i>=0;i--){const d=new Date(d0.getFullYear(),d0.getMonth()-i,1);months.push(d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0"))}
  const mv=months.map(m=>tx.filter(t=>String(t.txn_date).slice(0,7)===m&&!wIsLandItem(wItem(t.cost_item_id))).reduce((a,t)=>a+(Number(t.amount)||0),0));const mm=Math.max(1,...mv);
  const pay={};tx.forEach(t=>{const k=t.payment_type||"gl";pay[k]=(pay[k]||0)+(Number(t.amount)||0)});
  const leaves=wLeafItems().map(it=>({it,r:s.roll[it.code]||{act:0,bud:0,n:0}})).filter(x=>x.r.act).sort((a,b)=>b.r.act-a.r.act);
  const top=leaves.filter(x=>!wIsLandItem(x.it)).slice(0,8);const tmx=Math.max(1,...top.map(x=>x.r.act));
  const acc=wAcc(p.wipAccountId);
  return `<div class="wp-head"><button class="wp-btn sm ghost" onclick="wipDashOpen('')">→ كل المشاريع</button><h2>${wE(p.name||"")}</h2><span class="wp-tag blue">${wE(p.code||p.no||"")}</span><span class="wp-tag ${p.status==="active"?"ok":""}">${wE(WIP_STATUS[p.status]||"")}</span>${wCoTag(p)}<span class="sp"></span>
    ${wCan("add")?`<button class="wp-btn gold" onclick="wipSpendOpen({project:'${p.serverId}'})">➕ صرف على المشروع</button>`:""}<button class="wp-btn ghost" onclick="W.ui.rep.proj='${p.serverId}';go('wipRepItems')">📊 التكلفة على البنود</button><button class="wp-btn ghost" onclick="wipProjForm('${p.serverId}')">📁 ملف المشروع</button><button class="wp-btn ghost" onclick="wipProjForm('${p.serverId}','att')">📎 المرفقات${W.attCounts[p.serverId]?" ("+W.attCounts[p.serverId]+")":""}</button>
    <div class="sub">${wE(WIP_KIND[p.kind]||"")}${p.location?" — "+wE(p.location):""}${p.areaFeddan?" — "+wE(p.areaFeddan)+" فدان":""}${acc?" — حساب المشروع: "+wE(acc.account_code+" "+acc.account_name):""}</div></div>
  ${s.over.length?`<div class="wp-alert bad">⚠ ${s.over.length} بند تعدّى الموازنة: ${s.over.slice(0,5).map(it=>wE(it.name)).join("، ")}</div>`:""}
  <div class="wp-kpis">
    <div class="wp-kpi" style="--k:#1f4e79"><div class="l">إجمالي تكلفة المشروع</div><div class="v">${wN0(s.total)}</div><div class="h">${wShort(s.total)} جنيه</div></div>
    <div class="wp-kpi" style="--k:#c99724"><div class="l">الأرض</div><div class="v">${wN0(s.land)}</div><div class="h">${wPct(s.land,s.total).toFixed(1)}%</div></div>
    <div class="wp-kpi" style="--k:#2e75b6"><div class="l">التطوير والمصروفات</div><div class="v">${wN0(s.dev)}</div><div class="h">${tx.length} حركة</div></div>
    <div class="wp-kpi" style="--k:#1f7a4c"><div class="l">الموازنة</div><div class="v">${s.bud?wN0(s.bud):"—"}</div><div class="h">${s.bud?"اتصرف "+wN0(s.ab)+" ("+wPct(s.ab,s.bud).toFixed(1)+"%) — متبقي "+wN0(s.bud-s.ab):"اختيارية — حطها من ملف المشروع"}</div></div>
    ${p.areaFeddan?`<div class="wp-kpi" style="--k:#7a5c0b"><div class="l">تكلفة الفدان</div><div class="v">${wN0(s.total/Number(p.areaFeddan))}</div><div class="h">على ${wE(p.areaFeddan)} فدان</div></div>`:""}
  </div>
  <div class="wp-grid2">
   <div class="wp-card"><h3>المجموعات الرئيسية (بدون الأرض)<span class="sp"></span><span class="wp-tag">▮ فعلي ┃ موازنة</span></h3>
    ${devG.map(x=>`<div class="wp-hb"><span class="t">${wE(wCF(x.g.code)+" "+x.g.name)}</span><span class="b"><i style="width:${x.r.act/mx*100}%"></i>${x.r.bud?`<s style="left:${x.r.bud/mx*100}%"></s>`:""}</span><span class="n">${wN0(x.r.act)}</span></div>`).join("")||'<div class="wp-empty">لا توجد مصروفات تطوير بعد</div>'}</div>
   <div class="wp-card"><h3>المصروف الشهري (آخر 12 شهر، بدون الأرض)</h3><div class="wp-cols">${months.map((m,i)=>`<div class="c" title="${m}: ${wN(mv[i])}"><i style="height:${mv[i]/mm*120}px"></i><span>${m.slice(5)}/${m.slice(2,4)}</span></div>`).join("")}</div></div>
   <div class="wp-card"><h3>أعلى البنود صرفًا (بدون الأرض)</h3>${top.map(x=>{const b=wBudget(p,x.it.id);return `<div class="wp-hb"><span class="t" title="${wE(x.it.code)}">${wE(x.it.name)}</span><span class="b"><i style="width:${x.r.act/tmx*100}%;${b&&x.r.act>b?"background:#c0392b":""}"></i></span><span class="n">${wN0(x.r.act)}</span></div>`}).join("")||'<div class="wp-empty">—</div>'}</div>
   <div class="wp-card"><h3>طرق السداد</h3>${Object.keys(pay).map(k=>`<div class="wp-hb"><span class="t">${(WIP_PAY[k]||WIP_PAY.gl).i} ${(WIP_PAY[k]||WIP_PAY.gl).l}</span><span class="b"><i style="width:${pay[k]/Math.max(1,s.total)*100}%"></i></span><span class="n">${wN0(pay[k])}</span></div>`).join("")||'<div class="wp-empty">—</div>'}</div>
  </div>
  <div class="wp-card"><h3>آخر حركات المشروع<span class="sp"></span><a class="wp-link" onclick="W.ui.txF.proj='${p.serverId}';go('wipTxns')">كل الحركات</a></h3>${wRecent(tx,8)}</div>`;
}

/* ---------- صرف على المشروع ---------- */
function wipSpendPage(){return `<div class="wp-head"><h2>➕ صرف على المشروع</h2><span class="sp"></span>${wCan("add")?'<button class="wp-btn gold" onclick="wipSpendOpen()">فتح شاشة الصرف</button>':""}<button class="wp-btn ghost" onclick="go('wipTxns')">حركات المشاريع</button></div><div class="wp-card">${wRecent(W.txns.filter(wLive),10)}</div>`}
function wipSpendOpen(pre){
  if(!wNeedCo())return;if(!wCan("add"))return wToast("لا تملك صلاحية الصرف على المشاريع","err");
  if(!W.loaded){wipLoad().then(()=>wipSpendOpen(pre));return}
  const lastPid=W.ui.spendLastProj||((W.projects.find(p=>p.status==="active")||{}).serverId)||"";
  const S=W.ui.spend={project:(pre&&pre.project)||lastPid,item:(pre&&pre.item)||"",date:wToday(),amount:(pre&&pre.amount)||"",desc:(pre&&pre.desc)||"",pay:W.ui.spendLastPay||"custody",ref:"",party:(pre&&pre.party)||"",supplierId:(pre&&pre.supplierId)||"",payRef:"",journal:((W.journals.filter(j=>j.is_active!==false)[0])||{}).id||"",mode:"paid",accrualId:(pre&&pre.accrualId)||""};
  wModal("➕ صرف على المشروع",'<div id="wpSpendBody"></div>',`<button class="wp-btn pri" id="wpSpendSave" onclick="wipSpendSave()">✓ حفظ وترحيل</button><button class="wp-btn ghost" onclick="wCloseModal()">إلغاء</button>`);
  wipSpendPaint();
}
function wSpendSet(k,v){const S=W.ui.spend;if(!S)return;S[k]=v;if(k==="mode"){wipSpendPaint();return}if(k==="pay"){S.payRef="";wipSpendPaint();return}if(k==="project"||k==="item"||k==="payRef")wipSpendPaint(true);else wipSpendPreview()}
function wPayRefOpts(S){
  if(S.pay==="custody")return `<option value="">— اختار العهدة —</option>`+W.custody.filter(c=>c.is_active!==false).map(c=>`<option value="${c.id}" ${S.payRef===c.id?"selected":""}>${wE(c.code+" — "+(c.owner_name||c.user_name||""))}</option>`).join("");
  if(S.pay==="safe")return `<option value="">— اختار الخزنة —</option>`+W.safes.map(c=>`<option value="${wE(c.code)}" ${S.payRef===c.code?"selected":""}>${wE(c.code+" — "+c.name)}</option>`).join("");
  if(S.pay==="bank")return `<option value="">— اختار البنك —</option>`+W.banks.filter(b=>!b.is_closed).map(c=>`<option value="${wE(c.code)}" ${S.payRef===c.code?"selected":""}>${wE(c.code+" — "+c.name)}</option>`).join("");
  return `<option value="">— اختار الحساب من شجرة الحسابات —</option>`+wLeafAccs().map(a=>`<option value="${a.id}" ${S.payRef===a.id?"selected":""}>${wE(a.account_code+" — "+a.account_name)}</option>`).join("");
}
function wPayCredit(S){
  if(S.pay==="custody"){const c=W.custody.find(x=>x.id===S.payRef);return c?{acc:c.gl_account_id,label:"عهدة "+(c.owner_name||c.code),missing:!c.gl_account_id?"العهدة مش مربوطة بحساب — اربطها من «تكويد العهد»":""}:null}
  if(S.pay==="safe"){const c=W.safes.find(x=>x.code===S.payRef);return c?{acc:c.account_id,label:"خزنة "+c.name,missing:!c.account_id?"الخزنة مش مربوطة بحساب":""}:null}
  if(S.pay==="bank"){const c=W.banks.find(x=>x.code===S.payRef);return c?{acc:c.account_id,label:"بنك "+c.name,missing:!c.account_id?"البنك مش مربوط بحساب":""}:null}
  const a=wAcc(S.payRef);return a?{acc:a.id,label:a.account_name,missing:""}:null;
}
function wipSpendPaint(keepFocus){
  const S=W.ui.spend,box=document.getElementById("wpSpendBody");if(!S||!box)return;
  const p=wProj(S.project);const it=wItem(S.item);const b=p&&it?wBudget(p,it.id):0;
  const accr=String(S.mode||"paid")==="accrued";
  const noSrc={custody:!W.custody.length,safe:!W.safes.length,bank:!W.banks.length,account:false}[S.pay];
  const modeSeg=`<label class="wp-f full"><span>نوع الحركة</span><div class="wp-seg" style="grid-template-columns:1fr 1fr">${[["paid","💸","مدفوع — يترحّل قيد"],["accrued","🧾","مستحق — بدون قيد"]].map(x=>`<button type="button" class="${(accr?"accrued":"paid")===x[0]?"on":""}" onclick="wSpendSet('mode','${x[0]}')"><div class="wp-segi"><b>${x[1]}</b><span>${x[2]}</span></div></button>`).join("")}</div></label>`;
  box.innerHTML=`<style>@media(max-width:760px){#wpSpendBody .wp-form{grid-template-columns:1fr 1fr!important;gap:8px!important}#wpSpendBody .wp-form>label.wp-f{min-width:0!important;width:auto!important;flex:none!important}#wpSpendBody .wp-form>label.wp-f.full{grid-column:1/-1}#wpSpendBody .wp-f>span{font-size:10.5px!important;font-weight:800;line-height:1.2}#wpSpendBody .wp-in{height:auto!important;min-height:36px!important;padding:6px 8px!important;font-size:12.5px!important;line-height:1.35!important;border-radius:8px!important}#wpSpendBody .wp-form>div.wp-f>div.wp-seg{gap:4px!important;grid-template-columns:repeat(4,1fr)!important}#wpSpendBody .wp-form>label.wp-f>div.wp-seg{gap:4px!important;grid-template-columns:1fr 1fr!important}#wpSpendBody .wp-jr:empty{display:none}#wpSpendBody .wp-seg>button{padding:6px 3px!important;border-radius:8px!important}#wpSpendBody .wp-segi b{font-size:14px;line-height:1.1}#wpSpendBody .wp-segi span{font-size:9.5px;line-height:1.15}.wp-modal-bg:has(#wpSpendBody){padding:0!important}.wp-modal-bg:has(#wpSpendBody) .wp-modal{max-width:100%!important;border-radius:0!important;min-height:100vh!important}.wp-modal-bg:has(#wpSpendBody) .mh{padding:9px 12px!important;position:sticky;top:0;background:#fff;z-index:2}.wp-modal-bg:has(#wpSpendBody) .mh h3{font-size:14px!important}.wp-modal-bg:has(#wpSpendBody) .mb{padding:10px 12px!important;max-height:none!important}.wp-modal-bg:has(#wpSpendBody) .mf{padding:8px 12px!important;gap:6px!important;position:sticky;bottom:0;background:#fff;border-top:1px solid var(--wp-line);z-index:2}.wp-modal-bg:has(#wpSpendBody) .mf .wp-btn{flex:1 1 auto!important;min-height:42px!important;font-size:12.5px!important}}@media(max-width:380px){#wpSpendBody .wp-form{grid-template-columns:1fr!important}}</style><style>@media(max-width:760px){#wpSpendBody .wp-form>label.wp-f{background:#f8fafc;border:1px solid #e8edf4;border-radius:10px;padding:6px 8px 7px;transition:border-color .18s,box-shadow .18s,background .18s}#wpSpendBody .wp-form>label.wp-f:focus-within{border-color:#2b6ca3;box-shadow:0 0 0 3px rgba(43,108,163,.13);background:#fff}#wpSpendBody .wp-form>div.wp-f.full{background:linear-gradient(180deg,#f3f8ff,#fff);border:1px solid #d9e6f6;border-radius:12px;padding:8px}#wpSpendBody .wp-f>span{color:#1f4e79}#wpSpendBody .wp-f>span::before{display:inline-block;margin-left:4px;font-size:11px;opacity:.9}#wpSpendBody .wp-form>label:nth-child(1)>span::before{content:"💸"}#wpSpendBody .wp-form>label:nth-child(2)>span::before{content:"📁"}#wpSpendBody .wp-form>label:nth-child(3)>span::before{content:"📅"}#wpSpendBody .wp-form>label:nth-child(4)>span::before{content:"🏷"}#wpSpendBody .wp-form>label:nth-child(5)>span::before{content:"💰"}#wpSpendBody .wp-form>label:nth-child(6)>span::before{content:"🏢"}#wpSpendBody .wp-form>label:nth-child(7)>span::before{content:"👤"}#wpSpendBody .wp-form>label:nth-child(8)>span::before{content:"📝"}#wpSpendBody .wp-form>div:nth-child(9)>span::before{content:"💳"}#wpSpendBody .wp-form>label:nth-child(10)>span::before{content:"📤"}#wpSpendBody .wp-form>label:nth-child(11)>span::before{content:"🔖"}#wpSpendBody .wp-form>label:nth-child(12)>span::before{content:"📘"}#wpSpendBody .wp-seg>button{background:#fff;border:1px solid #dbe3ee;transition:transform .14s,box-shadow .18s,background .18s,color .18s,border-color .18s}#wpSpendBody .wp-seg>button:hover{border-color:#2b6ca3}#wpSpendBody .wp-seg>button:active{transform:scale(.96)}#wpSpendBody .wp-seg>button.on{background:linear-gradient(180deg,#1f4e79,#2b6ca3)!important;color:#fff!important;border-color:#1f4e79!important;box-shadow:0 6px 14px rgba(31,78,121,.28)}#wpSpendBody .wp-seg>button.on .wp-segi span{color:#e8f1fb}#wpSpendBody .wp-in:focus{outline:none;border-color:#2b6ca3!important;box-shadow:0 0 0 3px rgba(43,108,163,.14)}.wp-modal-bg:has(#wpSpendBody) .wp-modal{animation:wpSpendIn .22s ease-out}@keyframes wpSpendIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}#wpSpendBody .wp-form>*{animation:wpSpendRow .26s ease-out both}#wpSpendBody .wp-form>*:nth-child(1){animation-delay:.02s}#wpSpendBody .wp-form>*:nth-child(2){animation-delay:.04s}#wpSpendBody .wp-form>*:nth-child(3){animation-delay:.06s}#wpSpendBody .wp-form>*:nth-child(4){animation-delay:.08s}#wpSpendBody .wp-form>*:nth-child(5){animation-delay:.1s}#wpSpendBody .wp-form>*:nth-child(6){animation-delay:.12s}#wpSpendBody .wp-form>*:nth-child(7){animation-delay:.14s}#wpSpendBody .wp-form>*:nth-child(8){animation-delay:.16s}#wpSpendBody .wp-form>*:nth-child(9){animation-delay:.18s}#wpSpendBody .wp-form>*:nth-child(10){animation-delay:.2s}#wpSpendBody .wp-form>*:nth-child(11){animation-delay:.22s}#wpSpendBody .wp-form>*:nth-child(12){animation-delay:.24s}@keyframes wpSpendRow{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}.wp-modal-bg:has(#wpSpendBody) .mf .wp-btn.pri{background:linear-gradient(180deg,#1f4e79,#2b6ca3);box-shadow:0 6px 16px rgba(31,78,121,.25);transition:transform .12s,box-shadow .18s}.wp-modal-bg:has(#wpSpendBody) .mf .wp-btn.pri:active{transform:scale(.97);box-shadow:0 2px 8px rgba(31,78,121,.2)}.wp-modal-bg:has(#wpSpendBody) .mh{background:linear-gradient(180deg,#f7fafd,#fff)}}@media(prefers-reduced-motion:reduce){#wpSpendBody .wp-form>*,.wp-modal-bg:has(#wpSpendBody) .wp-modal{animation:none!important}}</style><div class="wp-form">
   ${modeSeg}
   <label class="wp-f"><span>المشروع</span><select class="wp-in" onchange="wSpendSet('project',this.value)"><option value="">— اختار المشروع —</option>${wProjOpts(S.project)}</select></label>
   <label class="wp-f"><span>التاريخ</span><input class="wp-in" type="date" value="${S.date}" onchange="wSpendSet('date',this.value)"></label>
   <label class="wp-f full"><span>البند</span><input class="wp-in" placeholder="🔎 ابحث باسم البند أو كوده" oninput="wItemFilter(this.value)" style="margin-bottom:6px"><select class="wp-in" id="wpItemSel" onchange="wSpendSet('item',this.value)"><option value="">— اختار البند —</option>${wItemOpts(S.item,"",true)}</select></label>
   <label class="wp-f"><span>المبلغ</span><input class="wp-in" inputmode="decimal" value="${wE(S.amount)}" oninput="wSpendSet('amount',this.value.replace(/,/g,''))" placeholder="0.00" style="direction:ltr;text-align:right;font-weight:800"></label>
   <label class="wp-f"><span>المورد / المقاول (من الدليل)</span><select class="wp-in" onchange="wSpendSet('supplierId',this.value)"><option value="">— بدون ربط —</option>${(state.suppliers||[]).map(x=>`<option value="${wE(x.id)}" ${String(S.supplierId||"")===String(x.id)?"selected":""}>${wE(x.name)}</option>`).join("")}</select></label>
   <label class="wp-f"><span>اسم المستفيد (لو مش في الدليل)</span><input class="wp-in" value="${wE(S.party)}" oninput="wSpendSet('party',this.value)"></label>
   <label class="wp-f full"><span>البيان</span><input class="wp-in" value="${wE(S.desc)}" oninput="wSpendSet('desc',this.value)" placeholder="مثال: توريد زلط للموقع"></label>
   ${accr?"":`<div class="wp-f full"><span>نوع السداد</span><div class="wp-seg">${["custody","safe","bank","account"].map(k=>`<button type="button" class="${S.pay===k?"on":""}" onclick="wSpendSet('pay','${k}')"><div class="wp-segi"><b>${WIP_PAY[k].i}</b><span>${WIP_PAY[k].l}</span></div></button>`).join("")}</div></div>
   <label class="wp-f"><span>${{custody:"العهدة",safe:"الخزنة",bank:"البنك",account:"الحساب"}[S.pay]}</span><select class="wp-in" onchange="wSpendSet('payRef',this.value)">${wPayRefOpts(S)}</select></label>
   <label class="wp-f"><span>رقم مرجع / إيصال (اختياري)</span><input class="wp-in" value="${wE(S.ref)}" oninput="wSpendSet('ref',this.value)"></label>
   <label class="wp-f"><span>اليومية</span><select class="wp-in" onchange="wSpendSet('journal',this.value)">${W.journals.filter(j=>j.is_active!==false).map(j=>`<option value="${j.id}" ${S.journal===j.id?"selected":""}>${wE(j.journal_code+" — "+(j.journal_name||""))}</option>`).join("")}</select></label>`}
  </div>
  ${accr?'<div class="wp-alert info" style="margin-top:10px">حركة «مستحق» بتتحسب في تكلفة المشروع والموازنة من غير أي قيد ولا حركة خزنة/عهدة. لما تدفعها فعليًا اضغط «سداد» من «حركات المشاريع» والقيد يترحّل وقتها.</div>':(noSrc?`<div class="wp-alert" style="margin-top:10px">مفيش ${{custody:"عهد",safe:"خزن",bank:"بنوك"}[S.pay]} متكودة للشركة دي لسه — كودها من شاشتها الأول، أو اختار «حساب».</div>`:"")}
  ${p&&!p.wipAccountId&&!accr?`<div class="wp-alert bad" style="margin-top:10px">المشروع ده مش مربوط بحساب مشروع تحت التنفيذ — اربطه من ملف المشروع.</div>`:""}
  ${b?`<div class="wp-alert info" style="margin-top:10px">موازنة البند في المشروع: ${wN(b)} — المصروف لحد دلوقتي: ${wN(((wRollup(wProjTxns(p.serverId))[it.code])||{}).act||0)}</div>`:""}
  <div class="wp-jr" id="wpJr" style="margin-top:10px"></div>`;
  wipSpendPreview();
}
function wItemFilter(q){q=String(q||"").trim();const sel=document.getElementById("wpItemSel");if(!sel)return;const S=W.ui.spend;
  const list=wLeafItems().filter(x=>!q||x.name.indexOf(q)>=0||x.code.indexOf(q.replace(/[-\s]/g,""))>=0);
  sel.innerHTML=`<option value="">— اختار البند (${list.length}) —</option>`+(q?list.map(x=>`<option value="${x.id}" ${S.item===x.id?"selected":""}>${wE(wCF(x.code)+" — "+x.name)}</option>`).join(""):wItemOpts(S.item,"",true));
  if(q&&list.length===1){sel.value=list[0].id;S.item=list[0].id;wipSpendPreview()}}
function wipSpendPreview(){
  const S=W.ui.spend,box=document.getElementById("wpJr");if(!S||!box)return;
  if(String(S.mode||"paid")==="accrued"){const p=wProj(S.project),it=wItem(S.item),amt=Number(S.amount)||0;
    box.innerHTML=`<b>مفيش قيد — حركة مستحقة</b><table><tr><td>المشروع</td><td>${p?wE((p.code||"")+" "+(p.name||"")):"—"}</td><td class="n" style="direction:ltr;text-align:left">${wN(amt)}</td></tr><tr><td>البند</td><td>${it?wE(wCF(it.code)+" "+it.name):"—"}</td><td></td></tr></table><div style="margin-top:6px;color:#475467">بتتحسب في تكلفة المشروع والموازنة، ومش بتعمل أي حركة في الخزنة أو العهدة أو البنوك.</div>`;return}
  const p=wProj(S.project),it=wItem(S.item),cr=wPayCredit(S),amt=Number(S.amount)||0,dr=p&&wAcc(p.wipAccountId),cra=cr&&wAcc(cr.acc),cc=it&&wCC(it.cost_center_id);
  box.innerHTML=`<b>القيد اللي هيترحّل تلقائيًا</b><table><tr><td>من حـ/</td><td>${dr?wE(dr.account_code+" "+dr.account_name):"<span class='neg'>حساب المشروع؟</span>"}${it?` <span class="wp-tag">${wE(wCF(it.code)+" "+it.name)}</span>`:""}${cc?` <span class="wp-tag">مركز ${wE(cc.center_code)}</span>`:""}</td><td class="n" style="direction:ltr;text-align:left">${wN(amt)}</td></tr>
   <tr><td>إلى حـ/</td><td>${cra?wE(cra.account_code+" "+cra.account_name):"<span class='neg'>"+(cr&&cr.missing?wE(cr.missing):"اختار "+(WIP_PAY[S.pay]||{}).l)+"</span>"}</td><td class="n" style="direction:ltr;text-align:left">${wN(amt)}</td></tr></table>
   ${S.pay!=="account"?`<div style="margin-top:6px;color:#475467">وهيتسجل حركة صرف في ${S.pay==="custody"?"العهدة (والرصيد يقل)":S.pay==="safe"?"الخزنة":"البنك"} مربوطة بنفس القيد.</div>`:""}`;
}
function wPeriodFor(date){const p=W.periods.find(x=>x.start_date<=date&&x.end_date>=date);return p||null}
async function wNextEntryNo(date){const prefix=String(parseInt(date.slice(5,7),10));const q=await sb.from("gl_entries").select("entry_no").like("entry_no",prefix+"____").order("entry_no",{ascending:false}).limit(30);if(q.error)throw q.error;
  const nums=(q.data||[]).map(r=>String(r.entry_no||"")).filter(n=>/^\d+$/.test(n)&&n.length===prefix.length+4).map(n=>parseInt(n.slice(prefix.length),10));return prefix+String((nums.length?Math.max(...nums):0)+1).padStart(4,"0")}
async function wNextTxnNo(){const q=await sb.from("con_project_txns").select("txn_no").like("txn_no","TRX-%").order("txn_no",{ascending:false}).limit(1);const last=q.data&&q.data[0]?parseInt(String(q.data[0].txn_no).replace(/\D/g,""),10)||0:0;return "TRX-"+String(last+1).padStart(4,"0")}
async function wNextTreasuryNo(){let mx=0;try{(state.treasuryEntries||[]).forEach(e=>{if(e.direction==="out")mx=Math.max(mx,Number(e.no)||0)})}catch(e){}
  try{const q=await sb.from("treasury_entries").select("data").eq("direction","out").is("deleted_at",null).order("created_at",{ascending:false}).limit(200);(q.data||[]).forEach(r=>{mx=Math.max(mx,Number(r.data&&r.data.no)||0)})}catch(e){}return mx+1}
let __wipSaving=false;
async function wipAccrualSave(){
  const S=W.ui.spend;if(!S||__wipSaving)return;if(!wNeedCo())return;const CO=wCo();
  const p=wProj(S.project),it=wItem(S.item),amt=Math.round((Number(S.amount)||0)*100)/100;
  if(!p)return wToast("اختار المشروع","err");if(String(p.status||"")==="closed")return wToast("المشروع مقفول — مينفعش يتصرف عليه","err");if(!it)return wToast("اختار البند","err");
  if(!(amt>0))return wToast("اكتب المبلغ","err");if(!S.date)return wToast("اختار التاريخ","err");
  const btn=document.getElementById("wpSpendSave");__wipSaving=true;if(btn){btn.disabled=true;btn.textContent="⏳ جاري الحفظ…"}
  try{
    const txnNo=await wNextTxnNo();const desc=(S.desc||it.name).trim();
    const row={company_id:CO,project_id:p.serverId,txn_no:txnNo,txn_date:S.date,cost_item_id:it.id,amount:amt,description:desc,source:"manual",status:"accrued",payment_type:"accrual",party_name:S.party||null};
    let ins=await sb.from("con_project_txns").insert(Object.assign({},row,{supplier_id:S.supplierId||null})).select("*").single();
    if(ins.error&&/supplier_id/i.test(String(ins.error.message||""))){ins=await sb.from("con_project_txns").insert(row).select("*").single()}
    if(ins.error)throw ins.error;
    W.txns.push(ins.data);W.ui.spendLastProj=p.serverId;
    wCloseModal();wToast("✓ اتسجل مستحق "+txnNo+" بمبلغ "+wN(amt)+" — من غير قيد","ok");wipRefresh();
  }catch(e){console.error(e);wToast("تعذّر الحفظ: "+wErr(e),"err")}
  finally{__wipSaving=false;if(btn&&document.body.contains(btn)){btn.disabled=false;btn.textContent="✓ حفظ وترحيل"}}
}
function wipAccrualPay(id){
  const t=(W.txns||[]).find(x=>String(x.id)===String(id));if(!t)return;
  if(String(t.status||"")!=="accrued")return wToast("الحركة دي مش مستحقة","err");
  wipSpendOpen({project:t.project_id,item:t.cost_item_id,amount:Number(t.amount)||0,desc:t.description||"",party:t.party_name||"",accrualId:t.id});
  const S=W.ui.spend;if(S){S.mode="paid";wipSpendPaint()}
}
async function wipSpendSave(){
  const S=W.ui.spend;if(!S||__wipSaving)return;
  if(String(S.mode||"paid")==="accrued")return wipAccrualSave();
  if(!wNeedCo())return;const CO=wCo();
  const p=wProj(S.project),it=wItem(S.item),cr=wPayCredit(S),amt=Math.round((Number(S.amount)||0)*100)/100;
  if(!p)return wToast("اختار المشروع","err");if(String(p.status||"")==="closed")return wToast("المشروع مقفول — مينفعش يتصرف عليه","err");if(!it)return wToast("اختار البند","err");if((p._co&&p._co!==CO)||(it.company_id&&String(it.company_id)!==CO))return wToast("المشروع أو البند مش تبع الشركة المفتوحة","err");if(!(amt>0))return wToast("اكتب المبلغ","err");if(!S.date)return wToast("اختار التاريخ","err");
  if(!p.wipAccountId||!wAcc(p.wipAccountId))return wToast("المشروع مش مربوط بحساب — اربطه من ملف المشروع","err");
  if(!cr)return wToast("اختار "+WIP_PAY[S.pay].l,"err");if(cr.missing)return wToast(cr.missing,"err");if(!cr.acc||!wAcc(cr.acc))return wToast("حساب السداد غير موجود في دليل الحسابات","err");
  if(String(cr.acc)===String(p.wipAccountId))return wToast("حساب السداد هو نفس حساب المشروع","err");
  const j=W.journals.find(x=>x.id===S.journal)||W.journals.find(x=>x.is_active!==false);if(!j)return wToast("مفيش يومية متاحة","err");
  const per=wPeriodFor(S.date);
  const btn=document.getElementById("wpSpendSave");__wipSaving=true;if(btn){btn.disabled=true;btn.textContent="⏳ جاري الترحيل…"}
  if(WIP_SET.approveAbove>0&&amt>WIP_SET.approveAbove&&!wCan("approve")){__wipSaving=false;if(btn){btn.disabled=false;btn.textContent="✓ ترحيل الصرف"}return wipSpendPending(S,p,it,amt);}
  const who=wUser(),now=new Date().toISOString();let entry=null,lines=null,counterId=null,posted=false;
  const undo=async()=>{try{if(counterId&&S.pay==="custody")await sb.from("custody_entries").update({deleted_at:new Date().toISOString(),updated_by:who}).eq("id",counterId)}catch(e){}
    try{if(counterId&&(S.pay==="safe"||S.pay==="bank")){await sb.from("treasury_entries").update({deleted_at:new Date().toISOString(),deleted_reason:"تراجع تلقائي — فشل حفظ حركة المشروع"}).eq("id",counterId);try{state.treasuryEntries=(state.treasuryEntries||[]).filter(e=>e.id!==counterId)}catch(_){}}}catch(e){}
    if(entry){try{if(posted)await sb.rpc("gl_unpost_entry_authorized",{p_entry_id:entry.id})}catch(e){}try{await sb.from("gl_posting_sources").delete().eq("entry_id",entry.id)}catch(e){}try{await sb.from("gl_entry_lines").delete().eq("entry_id",entry.id);await sb.from("gl_entries").delete().eq("id",entry.id).eq("status","draft")}catch(e){}}};
  try{
    const txnNo=await wNextTxnNo();const entryNo=await wNextEntryNo(S.date);
    const desc=(S.desc||it.name).trim();const stmt=`صرف على مشروع ${p.code||p.no||""} — ${it.name}${S.party?" — "+S.party:""} — ${desc}`;
    const er=await sb.from("gl_entries").insert({company_id:CO,entry_no:entryNo,journal_id:j.id,fiscal_year_id:per?per.fiscal_year_id:null,period_id:per?per.id:null,entry_date:S.date,document_date:S.date,description:stmt+" — [مستند: مشاريع "+txnNo+"]",status:"draft",currency_code:"EGP",exchange_rate:1,total_debit:amt,total_credit:amt}).select("*").single();
    if(er.error)throw er.error;entry=er.data;
    const lr=await sb.from("gl_entry_lines").insert([
      {company_id:CO,entry_id:entry.id,line_no:1,account_id:p.wipAccountId,description:stmt,debit:amt,credit:0,cost_center_id:it.cost_center_id||null,party_name:S.party||null,project_id:p.serverId,cost_item_id:it.id},
      {company_id:CO,entry_id:entry.id,line_no:2,account_id:cr.acc,description:stmt,debit:0,credit:amt,party_name:S.party||null}]).select("id,line_no");
    if(lr.error)throw lr.error;lines=lr.data||[];
    const pr=await sb.rpc("gl_post_entry_authorized",{p_entry_id:entry.id});if(pr.error)throw pr.error;posted=true;
    const wipAcc=wAcc(p.wipAccountId);
    if(S.pay==="custody"){
      const cq=await sb.from("custody_entries").insert({company_id:CO,account_id:S.payRef,entry_type:"out",entry_date:S.date,amount:amt,description:stmt,project:(p.code||"")+" "+(p.name||""),expense_item_name:it.name,expense_item_no:it.code,gl_account_id:p.wipAccountId,gl_account_code:wipAcc.account_code,gl_account_name:wipAcc.account_name,gl_entry_id:String(entry.id),gl_entry_no:entryNo,posted_at:now,posted_by:who,created_by:who}).select("id").single();
      if(cq.error)throw cq.error;counterId=cq.data.id;
      try{if(typeof custodyCache!=="undefined"&&custodyCache)custodyCache.loaded=false}catch(_){}
    }else if(S.pay==="safe"||S.pay==="bank"){
      const id="tx_"+Date.now()+"_wip"+Math.random().toString(36).slice(2,6);const no=await wNextTreasuryNo();
      const data={id,no,date:S.date,notes:stmt,refNo:S.ref||"",amount:amt,method:S.pay==="safe"?"cash":"transfer",status:S.pay==="safe"?"cash":"transfer",dueDate:"",fromAdj:false,
        glLines:[{desc:stmt,amount:amt,accountId:p.wipAccountId,budgetKey:"",accountCode:wipAcc.account_code,accountName:wipAcc.account_name,expenseItemId:"",expenseItemNo:it.code,expenseItemName:it.name}],
        postedAt:now,postedBy:who,supplier:"",treasury:S.payRef,bankDrawn:"",createdAt:Date.now(),createdBy:String((typeof currentUser!=="undefined"&&currentUser&&currentUser.no)||""),direction:"out",entryKind:"gl",projectId:p.serverId,chequeDate:"",linkedTxId:"",allocations:[],wasCollected:false,
        expenseItemId:"",expenseItemNo:it.code,expenseItemName:it.name,postedEntryId:entry.id,postedEntryNo:entryNo,postedJournal:String(j.journal_code),adjustmentKind:"",allocationType:"",targetSupplier:"",sourceModule:"wip",wipTxnNo:txnNo};
      const tq=await sb.from("treasury_entries").insert({company_id:CO,id,direction:"out",entry_date:S.date,data}).select("id").single();if(tq.error)throw tq.error;counterId=id;
      try{if(typeof txReady!=="undefined"&&txReady&&Array.isArray(state.treasuryEntries)){state.treasuryEntries.push(data);try{if(typeof txSnap!=="undefined"&&txSnap&&typeof txHash==="function")txSnap.set(id,txHash(data))}catch(_){}}}catch(_){}
    }
    const drLine=lines.find(l=>l.line_no===1)||{};
    const ti=await sb.from("con_project_txns").insert({company_id:CO,project_id:p.serverId,txn_no:txnNo,txn_date:S.date,cost_item_id:it.id,amount:amt,description:desc,source:"manual",gl_entry_id:entry.id,gl_line_id:drLine.id||null,counter_account_id:cr.acc,status:"posted",created_by:who,payment_type:S.pay,payment_ref:counterId||S.payRef||null,party_name:S.party||null}).select("*").single();
    if(ti.error)throw ti.error;
    try{await sb.from("gl_posting_sources").insert({company_id:CO,entry_id:entry.id,source_system:"مشاريع تحت التنفيذ",source_ref:txnNo,source_table:"con_project_txns",source_id:String(ti.data.id),source_event:"spend"})}catch(_){}
    try{if(typeof audit==="function")audit("wip_spend",`صرف على مشروع ${p.code||""} — ${it.name} — ${wN(amt)} — قيد ${entryNo}`)}catch(_){}
    W.txns.push(ti.data);W.ui.spendLastProj=p.serverId;W.ui.spendLastPay=S.pay;
    if(S.supplierId&&ti.data){try{const up=await sb.from("con_project_txns").update({supplier_id:S.supplierId}).eq("id",ti.data.id).select("*").single();if(!up.error&&up.data)Object.assign(ti.data,up.data)}catch(_){}}
    if(S.accrualId){const acc=(W.txns||[]).find(x=>String(x.id)===String(S.accrualId));
      if(acc){const up=await sb.from("con_project_txns").update({status:"settled",description:String(acc.description||"")+" — اتحول لسداد "+txnNo}).eq("id",acc.id).select("*").single();
        if(!up.error&&up.data)Object.assign(acc,up.data)}}
    wCloseModal();wToast(`✓ اتسجل الصرف ${txnNo} واترحّل بقيد ${entryNo}`,"ok");wipRefresh();
  }catch(e){
    console.error(e);await undo();wToast("تعذّر الحفظ — مفيش حاجة اتسجلت: "+wErr(e),"err");
  }finally{__wipSaving=false;if(btn&&document.body.contains(btn)){btn.disabled=false;btn.textContent="✓ حفظ وترحيل"}}
}

/* ---------- الحركات ---------- */
function wTxFiltered(){const F=W.ui.txF,q=String(F.q||"").trim();
  return W.txns.filter(t=>(!F.noLand||!wIsLandItem(wItem(t.cost_item_id)))&&(F.showCancel||(wLive(t)&&String(t.status||"")!=="settled"))&&(!F.proj||String(t.project_id)===String(F.proj))&&(!F.pay||(t.payment_type||"gl")===F.pay)&&(!F.from||String(t.txn_date)>=F.from)&&(!F.to||String(t.txn_date)<=F.to)
   &&(!F.item||(()=>{const it=wItem(t.cost_item_id),f=wItem(F.item);let c=it,g=0;while(c&&f&&g++<9){if(c.code===f.code)return true;c=c.parent_code?wItemByCode(c.parent_code):null}return false})())
   &&(!q||[t.txn_no,t.description,t.party_name,(wItem(t.cost_item_id)||{}).name].join(" ").indexOf(q)>=0)).sort((a,b)=>String(b.txn_date).localeCompare(String(a.txn_date))||String(b.txn_no).localeCompare(String(a.txn_no)))}
function wTxSet(k,v){W.ui.txF[k]=v;wipRefresh()}
function wipTxnsView(){
  const F=W.ui.txF,rows=wTxFiltered(),tot=rows.filter(wCounts).reduce((a,t)=>a+(Number(t.amount)||0),0),pend=rows.filter(t=>wLive(t)&&String(t.status||"")==="pending");
  return `<div class="wp-head"><h2>🧾 حركات المشاريع</h2><span class="sp"></span>${wCan("add")?'<button class="wp-btn gold" onclick="wipSpendOpen({project:W.ui.txF.proj})">➕ صرف على مشروع</button>':""}${wCan("approve")?'<button class="wp-btn ghost" onclick="wipSetPrompt()">⚙ اعتماد الصرف</button>':""}<button class="wp-btn ghost" onclick="wTxXlsx()">⬇ Excel</button><button class="wp-btn ghost" onclick="wipReload()">↻</button>
   <div class="sub">كل حركة مدفوعة مربوطة بقيدها، والمستحقات بتتحول لمدفوع بزر «سداد». الحركات اللي جاية من قيود سابقة بتتلغي من القيد نفسه.</div></div>
  <div class="wp-filters no-print">
   <label class="wp-f"><span>المشروع</span><select class="wp-in" onchange="wTxSet('proj',this.value)">${wProjOpts(F.proj,"كل المشاريع")}</select></label>
   <label class="wp-f"><span>البند</span><select class="wp-in" onchange="wTxSet('item',this.value)">${wItemOpts(F.item,"كل البنود",false)}</select></label>
   <label class="wp-f"><span>السداد</span><select class="wp-in" onchange="wTxSet('pay',this.value)"><option value="">الكل</option>${Object.keys(WIP_PAY).map(k=>`<option value="${k}" ${F.pay===k?"selected":""}>${WIP_PAY[k].l}</option>`).join("")}</select></label>
   <label class="wp-f"><span>من</span><input class="wp-in" type="date" value="${F.from}" onchange="wTxSet('from',this.value)"></label>
   <label class="wp-f"><span>إلى</span><input class="wp-in" type="date" value="${F.to}" onchange="wTxSet('to',this.value)"></label>
   <label class="wp-f"><span>بحث</span><input class="wp-in" value="${wE(F.q)}" onchange="wTxSet('q',this.value)" placeholder="رقم، بيان، مورد"></label>
   <label class="wp-f" style="min-width:auto"><span>&nbsp;</span><span style="display:flex;gap:6px;align-items:center;height:36px;font-size:12px"><input type="checkbox" ${F.showCancel?"checked":""} onchange="wTxSet('showCancel',this.checked)"> الملغي/المسدد</span></label>
   <label class="wp-f" style="min-width:auto"><span>&nbsp;</span><span class="wp-land-ck"><input type="checkbox" ${F.noLand?"checked":""} onchange="wTxSet('noLand',this.checked)"> بدون سعر الأرض</span></label>
  </div>
  <div class="wp-kpis"><div class="wp-kpi"><div class="l">عدد الحركات</div><div class="v">${rows.filter(wCounts).length}</div></div><div class="wp-kpi" style="--k:#c99724"><div class="l">إجمالي المدفوع</div><div class="v">${wN(rows.filter(t=>wCounts(t)&&!wIsAccr(t)).reduce((a,t)=>a+(Number(t.amount)||0),0))}</div></div><div class="wp-kpi" style="--k:#b8871a"><div class="l">إجمالي المستحق</div><div class="v">${wN(rows.filter(t=>String(t.status||"")==="accrued").reduce((a,t)=>a+(Number(t.amount)||0),0))}</div></div>${pend.length?`<div class="wp-kpi" style="--k:#b8860b"><div class="l">بانتظار الاعتماد</div><div class="v">${wN(pend.reduce((a,t)=>a+(Number(t.amount)||0),0))}</div></div>`:""}</div>
  <div class="wp-tw"><table class="wp-t" id="wpTxTable"><thead><tr><th>رقم</th><th>التاريخ</th><th>المشروع</th><th>البند</th><th>البيان</th><th>السداد</th><th class="n">المبلغ</th><th>القيد</th><th class="no-print"></th></tr></thead><tbody>
   ${rows.map(t=>{const p=wProj(t.project_id),it=wItem(t.cost_item_id),pt=WIP_PAY[t.payment_type]||WIP_PAY.gl;const accr=String(t.status||"")==="accrued",settled=String(t.status||"")==="settled";
     return `<tr class="${wLive(t)&&!settled?"":"cancel"}"><td><a class="wp-link" onclick="wipTxnOpen('${t.id}')">${wE(t.txn_no||"")}</a></td><td class="wp-dt">${wD(t.txn_date)}</td><td>${wE(p?(p.name||p.code||p.no):"")}</td><td class="tx-r">${wE(it?wCF(it.code)+" "+it.name:"—")}</td><td class="tx-r">${wE(t.description||"")}${t.party_name?`<div style="font-size:11px;color:#6b7686">${wE(t.party_name)}</div>`:""}</td><td>${accr?'<span class="wp-tag warn">مستحق</span>':settled?'<span class="wp-tag">مسدد</span>':`<span class="wp-tag">${pt.i} ${pt.l}</span>`}</td><td class="n">${wN(t.amount)}</td><td>${t.gl_entry_id?`<a class="wp-link" onclick="wipEntryOpen('${t.gl_entry_id}')">عرض القيد</a>`:(String(t.status||"")==="pending"?'<span class="wp-tag" style="background:#fdf3d9;color:#8a6d1f">⏳ بانتظار الاعتماد</span>':"—")}</td><td class="no-print" style="white-space:nowrap">${accr&&wCan("add")?`<button class="wp-btn sm gold" onclick="wipAccrualPay('${t.id}')">سداد</button> `:""}${wLive(t)&&String(t.status||"")==="pending"&&wCan("approve")?`<button class="wp-btn sm pri" onclick="wipApprove('${t.id}')">✓ اعتماد وترحيل</button> `:""}${wLive(t)&&wCan("edit")?`<button class="wp-btn sm ghost gz-keep-text" onclick="wipTxnReroute('${t.id}')">✎ تغيير البند</button> `:""}${wLive(t)&&!settled&&t.source!=="gl"&&wCan("delete")?`<button class="wp-btn sm dan danger" onclick="wipTxnCancel('${t.id}')">إلغاء</button>`:""}</td></tr>`}).join("")||'<tr><td colspan="9" class="wp-empty">لا توجد حركات بالفلتر ده</td></tr>'}
  </tbody><tfoot><tr><td colspan="6">${(p=>p?"إجمالي "+wE(p.name||p.code||""):"إجمالي كل المشاريع")(F.proj?wProj(F.proj):null)}${F.noLand?" (بدون سعر الأرض)":""}</td><td class="n">${wN(tot)}</td><td colspan="2"></td></tr></tfoot></table></div>`;
}
function wTxXlsx(){const t=document.getElementById("wpTxTable");if(!t)return;const c=t.cloneNode(true);c.querySelectorAll(".no-print").forEach(x=>x.remove());if(typeof glRptXlsx==="function")glRptXlsx("حركات المشاريع تحت التنفيذ",c.outerHTML,"حركات_المشاريع");else wToast("مكتبة Excel غير محمّلة","err")}
async function wipTxnOpen(id){const t=W.txns.find(x=>String(x.id)===String(id));if(!t)return;const p=wProj(t.project_id),it=wItem(t.cost_item_id),pt=WIP_PAY[t.payment_type]||WIP_PAY.gl;
  let ref="—";if(t.payment_type==="custody"&&t.payment_ref){const c=await sb.from("custody_entries").select("account_id").eq("id",t.payment_ref).maybeSingle();const a=c.data&&W.custody.find(x=>x.id===c.data.account_id);ref=a?a.code+" — "+(a.owner_name||""):"حركة عهدة"}
  else if(t.payment_type==="safe"||t.payment_type==="bank"){const c=await sb.from("treasury_entries").select("data").eq("id",t.payment_ref).maybeSingle();const d=c.data&&c.data.data;ref=d?((t.payment_type==="safe"?"خزنة ":"بنك ")+(d.treasury||"")+" — حركة رقم "+(d.no||"")):"—"}
  else if(t.payment_type==="account"||t.payment_type==="custody"){const a=wAcc(t.counter_account_id);ref=a?a.account_code+" "+a.account_name:"—"}
  wModal("حركة "+wE(t.txn_no||""),`<div class="wp-form">
   <div class="wp-f"><span>المشروع</span><b>${wE(p?(p.code||"")+" — "+p.name:"")}</b></div><div class="wp-f"><span>التاريخ</span><b>${wD(t.txn_date)}</b></div>
   <div class="wp-f"><span>البند</span><b>${wE(it?wCF(it.code)+" — "+it.name:"")}</b></div><div class="wp-f"><span>المبلغ</span><b style="direction:ltr;text-align:right">${wN(t.amount)}</b></div>
   <div class="wp-f full"><span>البيان</span><b>${wE(t.description||"")}</b></div>
   <div class="wp-f"><span>نوع السداد</span><b>${pt.i} ${pt.l}</b></div><div class="wp-f"><span>جهة السداد</span><b>${wE(ref)}${t.party_name?`<div style="font-size:11px;color:#6b7686;font-weight:500">${wE(t.party_name)}</div>`:""}</b></div>
   <div class="wp-f"><span>الحالة</span><b>${wLive(t)?'<span class="wp-tag ok">مرحّلة</span>':'<span class="wp-tag bad">ملغية</span>'}</b></div><div class="wp-f"><span>بواسطة</span><b>${wE(t.created_by||"")}</b></div></div>`,
   `${t.gl_entry_id?`<button class="wp-btn pri" onclick="wipEntryOpen('${t.gl_entry_id}')">🧾 عرض القيد الأصلي</button>`:""}${wLive(t)&&wCan("edit")?`<button class="wp-btn ghost" onclick="wipTxnReroute('${t.id}')">✎ تغيير البند</button>`:""}${wLive(t)&&t.source!=="gl"&&wCan("delete")?`<button class="wp-btn dan danger" onclick="wipTxnCancel('${t.id}')">إلغاء الحركة</button>`:""}<button class="wp-btn ghost" onclick="wCloseModal()">إغلاق</button>`)}
async function wipEntryOpen(entryId){
  const [e,l]=await Promise.all([sb.from("gl_entries").select("*").eq("id",entryId).maybeSingle(),sb.from("gl_entry_lines").select("*").eq("entry_id",entryId).order("line_no")]);
  if(e.error||!e.data)return wToast("تعذّر فتح القيد: "+wErr(e.error||"غير موجود"),"err");const E=e.data,L=l.data||[];
  const td=L.reduce((a,x)=>a+(Number(x.debit)||0),0),tc=L.reduce((a,x)=>a+(Number(x.credit)||0),0);const j=W.journals.find(x=>x.id===E.journal_id);
  wModal("🧾 قيد رقم "+wE(E.entry_no),`<div class="wp-kpis"><div class="wp-kpi"><div class="l">التاريخ</div><div class="v" style="font-size:15px">${wD(E.entry_date)}</div></div><div class="wp-kpi"><div class="l">اليومية</div><div class="v" style="font-size:15px">${wE(j?j.journal_code:"")}</div></div><div class="wp-kpi" style="--k:${E.status==="posted"?"#1f7a4c":"#b8871a"}"><div class="l">الحالة</div><div class="v" style="font-size:15px">${E.status==="posted"?"مرحّل":wE(E.status)}</div></div></div>
   <div style="font-size:12.5px;margin-bottom:8px">${wE(E.description||"")}</div>
   <div class="wp-tw"><table class="wp-t"><thead><tr><th>#</th><th>الحساب</th><th>البيان</th><th>مركز التكلفة</th><th>المشروع / البند</th><th class="n">مدين</th><th class="n">دائن</th></tr></thead><tbody>
   ${L.map(x=>{const a=wAcc(x.account_id),cc=wCC(x.cost_center_id),pp=wProj(x.project_id),it=wItem(x.cost_item_id);const linked=W.txns.find(t=>String(t.gl_line_id)===String(x.id)&&wLive(t));const lp=linked&&wProj(linked.project_id),li=linked&&wItem(linked.cost_item_id);
     return `<tr${linked?' style="background:#f3f8fd"':""}><td>${x.line_no||""}</td><td>${wE(a?a.account_code+" "+a.account_name:"")}</td><td>${wE(x.description||"")}</td><td>${wE(cc?cc.center_code+" "+cc.center_name:"")}</td><td>${pp||lp?wE(((pp||lp).code||"")+" / "+((it||li)?(it||li).name:"")):""}</td><td class="n">${Number(x.debit)?wN(x.debit):""}</td><td class="n">${Number(x.credit)?wN(x.credit):""}</td></tr>`}).join("")}
   </tbody><tfoot><tr><td colspan="5">الإجمالي</td><td class="n">${wN(td)}</td><td class="n">${wN(tc)}</td></tr></tfoot></table></div>`,
   `<button class="wp-btn ghost" onclick="wCloseModal()">إغلاق</button>${typeof glViewEntry==="function"?`<button class="wp-btn ghost" onclick="wCloseModal();try{if(typeof glState!=='undefined'&&glState.entries&&glState.entries.some(x=>x.id==='${E.id}'))glViewEntry('${E.id}');else{go('gl');setTimeout(()=>{try{glViewEntry('${E.id}')}catch(e){}},1200)}}catch(e){}">فتح في المحاسبة العامة</button>`:""}`,true)}
async function wipTxnCancel(id){if(!wNeedCo())return;
  const t=W.txns.find(x=>String(x.id)===String(id));if(!t||!wLive(t))return;
  if(t.source==="gl")return wToast("الحركة دي جاية من قيد يومية سابق — تتلغي أو تتعدل من القيد نفسه","err");
  if(!wCan("delete"))return wToast("لا تملك صلاحية إلغاء الحركات","err");
  const where={custody:"وحركة العهدة",safe:"وحركة الخزنة",bank:"وحركة البنك",account:""}[t.payment_type]||"";
  if(!await wConfirm(`إلغاء الحركة ${t.txn_no} بمبلغ ${wN(t.amount)}؟ هيتلغي القيد ${where} مع بعض.`,{danger:true,ok:"إلغاء الحركة"}))return;
  const who=wUser();
  try{
    let eno="";
    if(t.gl_entry_id){const g=await sb.from("gl_entries").select("entry_no,status").eq("id",t.gl_entry_id).maybeSingle();eno=g.data&&g.data.entry_no||"";
      if(g.data&&g.data.status==="posted"){const u=await sb.rpc("gl_unpost_entry_authorized",{p_entry_id:t.gl_entry_id});if(u.error)throw u.error}}
    const up=await sb.from("con_project_txns").update({status:"cancelled",gl_entry_id:null,gl_line_id:null,description:(t.description||"")+` (ملغي — كان قيد ${eno} — ${who})`,updated_at:new Date().toISOString()}).eq("id",t.id).select("*").single();
    if(up.error){if(t.gl_entry_id){try{await sb.rpc("gl_post_entry_authorized",{p_entry_id:t.gl_entry_id})}catch(_){}}throw up.error}
    if(t.gl_entry_id){try{await sb.from("gl_posting_sources").delete().eq("entry_id",t.gl_entry_id)}catch(_){}try{await sb.from("gl_entry_lines").delete().eq("entry_id",t.gl_entry_id);await sb.from("gl_entries").delete().eq("id",t.gl_entry_id).eq("status","draft")}catch(_){}}
    if(t.payment_type==="custody"&&t.payment_ref){await sb.from("custody_entries").update({deleted_at:new Date().toISOString(),updated_by:who,gl_entry_id:null,gl_entry_no:null,posted_at:null,posted_by:null}).eq("id",t.payment_ref);try{if(typeof custodyCache!=="undefined"&&custodyCache)custodyCache.loaded=false}catch(_){}}
    if((t.payment_type==="safe"||t.payment_type==="bank")&&t.payment_ref){await sb.from("treasury_entries").update({deleted_at:new Date().toISOString(),deleted_by:who,deleted_reason:"إلغاء من المشاريع تحت التنفيذ "+(t.txn_no||"")}).eq("id",t.payment_ref);
      try{state.treasuryEntries=(state.treasuryEntries||[]).filter(e=>e.id!==t.payment_ref);if(typeof txSnap!=="undefined"&&txSnap)txSnap.delete(t.payment_ref)}catch(_){}}
    Object.assign(t,up.data);try{if(typeof audit==="function")audit("wip_cancel",`إلغاء حركة مشروع ${t.txn_no} — قيد ${eno}`)}catch(_){}
    wCloseModal();wToast("✓ اتلغت الحركة والقيد"+(where?" "+where:""),"ok");wipRefresh();
  }catch(e){console.error(e);wToast("تعذّر الإلغاء: "+wErr(e),"err")}
}

/* ---------- المشاريع وملف المشروع ---------- */
function wipProjectsView(){
  const F=wPjF();
  let st=W.projects.map(p=>({p,s:wProjStats(p),att:Number(W.attCounts[p.serverId]||0)}));
  const q=String(F.q||"").trim().toLowerCase();
  if(q)st=st.filter(({p})=>((p.code||p.no||"")+" "+(p.name||"")+" "+(p.location||"")).toLowerCase().indexOf(q)>=0);
  if(F.st)st=st.filter(({p})=>String(p.status||"")===F.st);
  if(F.kind)st=st.filter(({p})=>String(p.kind||"")===F.kind);
  const key=F.sort||"code";
  const val=({p,s,att})=>{if(key==="bud")return Number(s.bud)||0;if(key==="act")return Number(s.total)||0;if(key==="pct")return s.bud?((Number(s.ab)||0)/(Number(s.bud)||1)):0;if(key==="last")return String(s.last||"");if(key==="cnt")return (s.tx||[]).length;if(key==="att")return att;if(key==="status")return String(p.status||"");if(key==="name")return String(p.name||"");return String(p.code||p.no||"")};
  st.sort((a,b)=>{const x=val(a),y=val(b);if(typeof x==="number"&&typeof y==="number")return (x-y)*F.dir;return String(x).localeCompare(String(y),"ar")*F.dir});
  const T=st.reduce((a,{p,s,att})=>{a.bud+=Number(s.bud)||0;a.act+=Number(s.total)||0;a.cnt+=(s.tx||[]).length;a.att+=att;return a},{bud:0,act:0,cnt:0,att:0});
  const th=(k,l,n)=>`<th class="${n?"n":""}" style="cursor:pointer;user-select:none" onclick="wPjSort('${k}')">${l}${F.sort===k?(F.dir>0?" ▲":" ▼"):""}</th>`;
  const diff=T.bud-T.act;
  return `<div class="wp-head"><h2>📁 المشاريع تحت التنفيذ</h2><span class="sp"></span>${wCan("add")?'<button class="wp-btn gold" onclick="wipProjForm()">➕ مشروع جديد</button>':""}<button class="wp-btn ghost" onclick="wipPrintEl('wpPjWrap','المشاريع تحت التنفيذ — الموازنة والتكلفة الفعلية')">🖨 طباعة / PDF</button><button class="wp-btn ghost" onclick="wipXlsxEl('wpPjWrap','المشاريع تحت التنفيذ','المشاريع_تحت_التنفيذ')">⬇ Excel</button><button class="wp-btn ghost" onclick="wipReload()">↻</button>
   <div class="sub">كل مشروع بموازنته وتكلفته الفعلية والفرق ونسبة الصرف وآخر حركة وعدد الحركات والمرفقات. اضغط على أي عنوان عمود للترتيب.</div></div>
  <div class="wp-filters no-print">
   <label class="wp-f"><span>بحث</span><input class="wp-in" value="${wE(F.q)}" onchange="wPjSet('q',this.value)" placeholder="كود، اسم، موقع"></label>
   <label class="wp-f"><span>الحالة</span><select class="wp-in" onchange="wPjSet('st',this.value)"><option value="">كل الحالات</option>${Object.keys(WIP_STATUS).map(k=>`<option value="${k}" ${F.st===k?"selected":""}>${WIP_STATUS[k]}</option>`).join("")}</select></label>
   <label class="wp-f"><span>النوع</span><select class="wp-in" onchange="wPjSet('kind',this.value)"><option value="">كل الأنواع</option>${Object.keys(WIP_KIND).map(k=>`<option value="${k}" ${F.kind===k?"selected":""}>${WIP_KIND[k]}</option>`).join("")}</select></label>
   <label class="wp-f" style="min-width:auto"><span>&nbsp;</span><button class="wp-btn ghost" style="height:36px" onclick="W.ui.pjF={q:'',st:'',kind:'',sort:'code',dir:1};wipRefresh()">✕ صفّر الفلتر</button></label>
  </div>
  <style>#wpPjCards{display:none}@media(max-width:760px){#wpPjWrap .wp-t{display:none}#wpPjCards{display:block}}</style>
  <div class="wp-tw" id="wpPjWrap"><table class="wp-t" id="wpPjTable"><thead><tr>${th("code","الكود")}${th("name","المشروع")}<th>النوع</th>${th("status","الحالة")}<th>الموقع</th><th class="n">المساحة</th>${th("bud","الموازنة",1)}${th("act","التكلفة الفعلية",1)}${th("bud","الفرق",1)}${th("pct","نسبة الصرف",1)}${th("last","آخر حركة")}${th("cnt","عدد الحركات",1)}${th("att","المرفقات",1)}<th class="no-print"></th></tr></thead><tbody>
  ${st.map(({p,s,att})=>{const d=(Number(s.bud)||0)-(Number(s.total)||0);const pc=s.bud?((Number(s.ab)||0)/(Number(s.bud)||1)*100):null;return `<tr><td><b>${wE(p.code||p.no||"")}</b></td><td><a class="wp-link" onclick="wipDashOpen('${p.serverId}')">${wE(p.name||"")}</a> ${wCoTag(p)}</td><td>${wE(WIP_KIND[p.kind]||"")}</td><td><span class="wp-tag ${p.status==="active"?"ok":""}">${wE(WIP_STATUS[p.status]||"")}</span></td><td>${wE(p.location||"")}</td><td class="n">${p.areaFeddan?wE(p.areaFeddan)+" ف":""}</td><td class="n">${s.bud?wN0(s.bud):"—"}</td><td class="n">${wN0(s.total)}</td><td class="n" style="color:${d<0?"#b3261e":""}">${s.bud?wN0(d):"—"}</td><td class="n">${pc===null?"—":pc.toFixed(1)+"%"}${pc!==null&&pc>100?' <span class="wp-tag bad">تجاوز</span>':""}</td><td class="wp-dt">${s.last?wD(s.last):"—"}</td><td class="n">${(s.tx||[]).length||"—"}</td><td class="n">${att||"—"}</td><td class="no-print"><button class="wp-btn sm" onclick="wipProjForm('${p.serverId}')">ملف المشروع</button></td></tr>`}).join("")||'<tr><td colspan="14" class="wp-empty">لا توجد مشاريع بالفلتر ده</td></tr>'}
  </tbody><tfoot><tr><td colspan="6">الإجمالي (${st.length} مشروع)</td><td class="n">${wN0(T.bud)}</td><td class="n">${wN0(T.act)}</td><td class="n" style="color:${diff<0?"#b3261e":""}">${wN0(diff)}</td><td class="n">${T.bud?(T.act/T.bud*100).toFixed(1)+"%":"—"}</td><td></td><td class="n">${T.cnt}</td><td class="n">${T.att}</td><td class="no-print"></td></tr></tfoot></table></div>
  <div id="wpPjCards">${st.map(({p,s,att})=>{const d=(Number(s.bud)||0)-(Number(s.total)||0);const pc=s.bud?((Number(s.ab)||0)/(Number(s.bud)||1)*100):null;return `<div class="wp-mcard" style="border:1px solid var(--wp-line);border-radius:10px;padding:10px;margin-bottom:8px;background:#fff"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b>${wE(p.code||p.no||"")} — ${wE(p.name||"")}</b><span class="wp-tag ${p.status==="active"?"ok":""}">${wE(WIP_STATUS[p.status]||"")}</span></div>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 10px;margin-top:8px;font-size:12px">
   <div>الموازنة: <b>${s.bud?wN0(s.bud):"—"}</b></div><div>الفعلي: <b>${wN0(s.total)}</b></div>
   <div>الفرق: <b style="color:${d<0?"#b3261e":""}">${s.bud?wN0(d):"—"}</b></div><div>نسبة الصرف: <b>${pc===null?"—":pc.toFixed(1)+"%"}</b></div>
   <div>آخر حركة: <b>${s.last?wD(s.last):"—"}</b></div><div>عدد الحركات: <b>${(s.tx||[]).length}</b></div>
   <div>المرفقات: <b>${att||"—"}</b></div><div>المساحة: <b>${p.areaFeddan?wE(p.areaFeddan)+" ف":"—"}</b></div></div>
   <div style="display:flex;gap:6px;margin-top:8px"><button class="wp-btn sm ghost" style="flex:1" onclick="wipDashOpen('${p.serverId}')">لوحة المشروع</button><button class="wp-btn sm" style="flex:1" onclick="wipProjForm('${p.serverId}')">ملف المشروع</button></div></div>`}).join("")||'<div class="wp-empty">لا توجد مشاريع بالفلتر ده</div>'}
   <div style="background:#f2f5f9;border-radius:10px;padding:10px;font-size:12px;font-weight:800">الإجمالي (${st.length} مشروع): موازنة ${wN0(T.bud)} — فعلي ${wN0(T.act)} — فرق ${wN0(diff)} — نسبة ${T.bud?(T.act/T.bud*100).toFixed(1)+"%":"—"}</div></div>`;
}
function wipProjForm(id,tab){
  const p=id?wProj(id):null;W.ui.projTab=tab||W.ui.projTab||"info";if(!p)W.ui.projTab="info";if(W.ui.projTab==="att"&&p&&W.att.proj!==p.serverId)W.att.list=[];
  W.ui.editProj=p?JSON.parse(JSON.stringify(p)):{code:"",name:"",kind:"development",purpose:"",status:"active",location:"",areaFeddan:"",wipAccountId:"",costCenterId:"",startDate:wToday(),endDate:"",notes:"",itemBudgets:{}};
  wModal(p?"📁 ملف المشروع — "+wE(p.code||""):"➕ مشروع جديد",'<div id="wpProjBody"></div>',`${wCan(p?"edit":"add")?'<button class="wp-btn pri" onclick="wipProjSave()">✓ حفظ</button>':""}${p&&String(p.status||"")!=="closed"?`<button class="wp-btn dan" onclick="wipCloseOpen('${p.serverId}')">🔒 إقفال المشروع</button>`:""}<button class="wp-btn ghost" onclick="wCloseModal()">إغلاق</button>`,true);wipProjPaint()}
function wPSet(k,v){W.ui.editProj[k]=v}
function wPBud(itemId,v){const P=W.ui.editProj;P.itemBudgets=P.itemBudgets||{};const n=Number(String(v).replace(/,/g,""))||0;if(n)P.itemBudgets[itemId]=n;else delete P.itemBudgets[itemId];const el=document.getElementById("wpBudTot");if(el)el.textContent=wN(wBudgetTotal(P))}
function wBudTotRefresh(){const P=W.ui.editProj,el=document.getElementById("wpBudTot");if(P&&el)el.textContent=wN(wBudgetTotal(P))}
function wipProjPaint(){
  const P=W.ui.editProj,box=document.getElementById("wpProjBody");if(!P||!box)return;const T=W.ui.projTab;
  const tabs=`<div class="wp-tabs">${[["info","البيانات الأساسية"],["budget","الموازنة على البنود"],["cost","التكلفة على البنود"],["txns","الحركات"],["att","المرفقات"+(P.serverId&&W.attCounts[P.serverId]?" ("+W.attCounts[P.serverId]+")":"")]].map(([k,l])=>`<button class="${T===k?"on":""}" onclick="W.ui.projTab='${k}';wipProjPaint()" ${!P.serverId&&k!=="info"&&k!=="budget"?"disabled":""}><div class="wp-tabi">${l}</div></button>`).join("")}</div>`;
  let body="";
  if(T==="info"){
    const wipAccs=wLeafAccs();
    body=`<div class="wp-form">
     <label class="wp-f"><span>كود المشروع</span><input class="wp-in" value="${wE(P.code||P.no||"")}" oninput="wPSet('code',this.value);wPSet('no',this.value)" placeholder="PRJ-2"></label>
     <label class="wp-f"><span>اسم المشروع</span><input class="wp-in" value="${wE(P.name||"")}" oninput="wPSet('name',this.value)"></label>
     <label class="wp-f"><span>نوع المشروع</span><select class="wp-in" onchange="wPSet('kind',this.value)">${Object.keys(WIP_KIND).map(k=>`<option value="${k}" ${P.kind===k?"selected":""}>${WIP_KIND[k]}</option>`).join("")}</select></label>
     <label class="wp-f"><span>الحالة</span><select class="wp-in" onchange="wPSet('status',this.value)">${Object.keys(WIP_STATUS).map(k=>`<option value="${k}" ${P.status===k?"selected":""}>${WIP_STATUS[k]}</option>`).join("")}</select></label>
     <label class="wp-f"><span>الغرض عند الإقفال</span><select class="wp-in" onchange="wPSet('purpose',this.value)"><option value="" ${!P.purpose?"selected":""}>لسه ما اتحددش</option><option value="sale" ${P.purpose==="sale"?"selected":""}>بيع (يتحول مخزون عقاري)</option><option value="own" ${P.purpose==="own"?"selected":""}>استخدام ذاتي (يتحول أصل ثابت)</option><option value="rent" ${P.purpose==="rent"?"selected":""}>إيجار (استثمار عقاري)</option></select></label>
     <label class="wp-f"><span>الموقع</span><input class="wp-in" value="${wE(P.location||"")}" oninput="wPSet('location',this.value)"></label>
     <label class="wp-f"><span>المساحة (فدان)</span><input class="wp-in" inputmode="decimal" value="${wE(P.areaFeddan||"")}" oninput="wPSet('areaFeddan',this.value)"></label>
     <label class="wp-f"><span>المساحة (م²) — اختياري</span><input class="wp-in" inputmode="decimal" value="${wE(P.areaM2||"")}" oninput="wPSet('areaM2',this.value)"></label>
     <label class="wp-f full"><span>حساب المشروع تحت التنفيذ (من دليل الحسابات)</span><select class="wp-in" onchange="wPSet('wipAccountId',this.value)"><option value="">— اختار الحساب —</option>${wipAccs.map(a=>`<option value="${a.id}" ${String(P.wipAccountId)===String(a.id)?"selected":""}>${wE(a.account_code+" — "+a.account_name)}</option>`).join("")}</select></label>
     <label class="wp-f"><span>مركز تكلفة المشروع (اختياري)</span><select class="wp-in" onchange="wPSet('costCenterId',this.value)"><option value="">—</option>${W.ccs.filter(c=>c.is_active!==false).map(c=>`<option value="${c.id}" ${String(P.costCenterId)===String(c.id)?"selected":""}>${wE(c.center_code+" — "+c.center_name)}</option>`).join("")}</select></label>
     <label class="wp-f"><span>تاريخ البداية</span><input class="wp-in" type="date" value="${wE(P.startDate||"")}" onchange="wPSet('startDate',this.value)"></label>
     <label class="wp-f"><span>التاريخ المتوقع للانتهاء</span><input class="wp-in" type="date" value="${wE(P.endDate||"")}" onchange="wPSet('endDate',this.value)"></label>
     <label class="wp-f"><span>رقم الرخصة</span><input class="wp-in" value="${wE(P.licenseNo||"")}" oninput="wPSet('licenseNo',this.value)"></label>
     <label class="wp-f"><span>تاريخ انتهاء الرخصة</span><input class="wp-in" type="date" value="${wE(P.licenseExpiry||"")}" onchange="wPSet('licenseExpiry',this.value)"></label>
     <label class="wp-f full"><span>ملاحظات</span><textarea class="wp-in" oninput="wPSet('notes',this.value)">${wE(P.notes||"")}</textarea></label></div>`;
  }else if(T==="budget"){
    const roll=P.serverId?wRollup(wProjTxns(P.serverId)):{};
    body=`<div class="wp-alert info">الموازنة اختيارية: سيب أي بند فاضي ومفيش تنبيه عليه. إجمالي المشروع = البنود + موازنة البنود غير الموزعة + الاحتياطي.</div>
    <div class="wp-form" style="margin-bottom:10px">
     <label class="wp-f"><span>موازنة بنود غير موزعة</span><input class="wp-in" inputmode="decimal" value="${wE(P.generalBudget||"")}" oninput="wPSet('generalBudget',this.value.replace(/,/g,''));wBudTotRefresh()" placeholder="0.00"></label>
     <label class="wp-f"><span>احتياطي / بند غير مستخدم</span><input class="wp-in" inputmode="decimal" value="${wE(P.contingencyBudget||"")}" oninput="wPSet('contingencyBudget',this.value.replace(/,/g,''));wBudTotRefresh()" placeholder="0.00"></label>
    </div>
    <div class="wp-kpis"><div class="wp-kpi"><div class="l">إجمالي الموازنة</div><div class="v" id="wpBudTot">${wN(wBudgetTotal(P))}</div></div></div>
    <div class="wp-tw" style="max-height:55vh"><table class="wp-t"><thead><tr><th>البند</th><th class="n">المصروف الفعلي</th><th class="n" style="width:170px">الموازنة</th></tr></thead><tbody>
    ${W.items.filter(x=>x.is_active!==false).map(x=>x.is_group?`<tr class="l${Math.min(2,x.level)}"><td colspan="3">${wE(wCF(x.code)+" "+x.name)}</td></tr>`:`<tr><td>${wE(wCF(x.code)+" "+x.name)}</td><td class="n">${roll[x.code]?wN(roll[x.code].act):""}</td><td><input class="wp-in" style="height:30px;direction:ltr;text-align:right" inputmode="decimal" value="${P.itemBudgets&&P.itemBudgets[x.id]?P.itemBudgets[x.id]:""}" onchange="wPBud('${x.id}',this.value)" placeholder="—"></td></tr>`).join("")}
    </tbody></table></div>
    <h4 style="margin:14px 0 6px">خطة الصرف الشهرية (اختيارية)</h4>
    <div class="muted" style="margin-bottom:6px">اكتب المخطط لكل شهر، والتقرير «الموازنة الزمنية مقابل الفعلي» هيقارن التراكمي.</div>
    <div class="wp-tw" style="max-height:40vh"><table class="wp-t"><thead><tr><th>الشهر</th><th class="n">المخطط</th></tr></thead><tbody>
    ${wPlanRows(P).map(r=>`<tr><td>${r.y}-${String(r.m).padStart(2,"0")}</td><td><input class="wp-in" style="height:30px;direction:ltr;text-align:right" inputmode="decimal" value="${r.v||""}" onchange="wPlanSet('${r.k}',this.value)" placeholder="—"></td></tr>`).join("")}
    </tbody></table></div>`;
  }else if(T==="cost"){body=wipCostTabBar(P)+wRepTable(P.serverId,"","",3,true,false)}
  else if(T==="att"){body=wAttView(P)}
  else{const tx=W.txns.filter(t=>String(t.project_id)===String(P.serverId)&&wLive(t));body=wRecent(tx,500)}
  box.innerHTML=tabs+body;
  try{const on=box.querySelector(".wp-tabs button.on");if(on)on.scrollIntoView({block:"nearest",inline:"nearest"})}catch(e){}
}
async function wipProjSave(){
  const P=W.ui.editProj;if(!P)return;if(!wNeedCo())return;P.code=String(P.code||"").trim();P.no=P.code;P.name=String(P.name||"").trim();P.unit="wip";
  if(!P.code||!P.name)return wToast("اكتب كود واسم المشروع","err");
  if(W.projects.some(x=>x.serverId!==P.serverId&&String(x.code||x.no||"").toLowerCase()===P.code.toLowerCase()))return wToast("الكود ده مستخدم لمشروع تاني","err");
  try{
    const live=(state.conProjects||[]).find(x=>P.serverId&&String(x.serverId)===String(P.serverId));
    const rec=live?Object.assign(live,P):Object.assign({id:P.id||("prj_"+Date.now()),budgetItems:[],actualCosts:[]},P);
    const _sig=x=>JSON.stringify({i:(x&&x.itemBudgets)||{},g:Number(x&&x.generalBudget)||0,c:Number(x&&x.contingencyBudget)||0});
    if(_sig(rec)!==_sig(live||{})){rec.budgetHistory=((live&&live.budgetHistory)||[]).concat([{at:new Date().toISOString(),by:(typeof wUser==="function"?wUser():""),from:wBudgetTotal(live||{}),to:wBudgetTotal(rec)}]).slice(-50);}
    if(typeof igSyncPush==="function"){await igSyncPush("conProjects",rec)}else{
      const body={data:Object.assign({},rec),updated_at:new Date().toISOString()};if(!rec.serverId)body.company_id=wCo();delete body.data.serverId;Object.keys(body.data).forEach(k=>{if(k[0]==="_")delete body.data[k]});
      const r=rec.serverId?await sb.from("con_projects").update(body).eq("id",rec.serverId).select().single():await sb.from("con_projects").insert(body).select().single();if(r.error)throw r.error;rec.serverId=r.data.id}
    if(!live&&Array.isArray(state.conProjects))state.conProjects.push(rec);
    await wipLoad(true);wToast("✓ اتحفظ المشروع","ok");wCloseModal();wipRefresh();
  }catch(e){console.error(e);wToast("تعذّر حفظ المشروع: "+wErr(e),"err")}
}

/* ---------- مرفقات المشروع ---------- */
function wAttIc(m,n){m=String(m||"");n=String(n||"").toLowerCase();if(m.includes("pdf")||n.endsWith(".pdf"))return"📕";if(m.indexOf("image/")===0)return"🖼️";if(/\.(xlsx?|csv)$/.test(n))return"📗";if(/\.(docx?)$/.test(n))return"📘";if(/\.(dwg|dxf)$/.test(n))return"📐";return"📄"}
function wAttName(n){n=String(n||"مرفق");const m=n.match(/^(.*)\.([A-Za-z0-9]{1,5})$/);return m&&m[1]?'<bdi>'+wE(m[1])+'</bdi> <span class="ext">'+wE(m[2].toUpperCase())+'</span>':'<bdi>'+wE(n)+'</bdi>'}
function wSize(b){b=Number(b)||0;if(b>=1048576)return (b/1048576).toFixed(1)+" ميجا";if(b>=1024)return Math.round(b/1024)+" كيلو";return b+" بايت"}
async function wAttLoad(projId){W.att.proj=projId;W.att.loading=true;W.att.err="";
  try{const r=await sb.from("con_project_attachments").select("id,company_id,project_id,category,file_name,mime_type,size,note,created_by,created_at").eq("project_id",projId).order("created_at",{ascending:false});if(r.error)throw r.error;
    const co=wCo();W.att.list=(r.data||[]).filter(x=>!co||String(x.company_id)===co);W.attCounts[projId]=W.att.list.length}
  catch(e){W.att.list=[];W.att.err=wErr(e)}
  W.att.loading=false;if(W.ui.projTab==="att"&&W.ui.editProj&&String(W.ui.editProj.serverId)===String(projId))wipProjPaint()}
function wAttView(P){
  if(!P||!P.serverId)return '<div class="wp-empty">احفظ المشروع الأول، وبعدها تقدر ترفع مرفقاته.</div>';
  if(W.att.proj!==P.serverId&&!W.att.loading){wAttLoad(P.serverId);return '<div class="wp-empty">⏳ جاري تحميل المرفقات…</div>'}
  const canAdd=wCan("add")&&(!P._co||P._co===wCo()),canDel=wCan("delete");
  const up=canAdd?`<div class="wp-att-up">
    <label class="wp-f"><span>نوع المستند</span><select class="wp-in" onchange="W.att.cat=this.value">${Object.keys(WIP_ATT_CAT).map(k=>`<option value="${k}" ${W.att.cat===k?"selected":""}>${WIP_ATT_CAT[k]}</option>`).join("")}</select></label>
    <label class="wp-f"><span>ملاحظة (اختياري)</span><input class="wp-in" value="${wE(W.att.note)}" oninput="W.att.note=this.value" placeholder="مثلاً: رخصة رقم … سارية لحد …"></label>
    <label class="wp-att-pick ${W.att.busy?"busy":""}">${W.att.busy?"⏳ جاري الرفع…":"📎 اختار ملف وارفعه"}<input type="file" multiple accept="application/pdf,image/*,.doc,.docx,.xls,.xlsx,.dwg,.dxf" onchange="wAttPick(this)" ${W.att.busy?"disabled":""}></label>
  </div><div class="wp-note">لحد 5 ميجا للملف. مرفقات المشروع بتتشاف بس من الشركة اللي المشروع تبعها.</div>`:(wConsol()?'<div class="wp-alert info">العرض المجمّع للقراءة بس — ادخل على شركة المشروع علشان ترفع مرفقات.</div>':"");
  if(W.att.loading)return up+'<div class="wp-empty">⏳ جاري تحميل المرفقات…</div>';
  if(W.att.err)return up+'<div class="wp-alert bad">تعذّر تحميل المرفقات: '+wE(W.att.err)+'</div>';
  const L=W.att.list;if(!L.length)return up+'<div class="wp-empty">مفيش مرفقات لسه للمشروع ده.</div>';
  const groups={};L.forEach(a=>{const k=WIP_ATT_CAT[a.category]?a.category:"other";(groups[k]=groups[k]||[]).push(a)});
  return up+'<div class="wp-att-list">'+Object.keys(WIP_ATT_CAT).filter(k=>groups[k]).map(k=>`<div class="wp-att-g"><div class="gh">${WIP_ATT_CAT[k]} <span>${groups[k].length}</span></div>${groups[k].map(a=>`<div class="wp-att">
    <div class="ic">${wAttIc(a.mime_type,a.file_name)}</div>
    <div class="mt"><a class="nm" onclick="wAttOpen('${a.id}')">${wAttName(a.file_name)}</a><div class="sub">${wSize(a.size)} · ${wD(a.created_at)}${a.created_by?" · "+wE(a.created_by):""}</div>${a.note?`<div class="nt">${wE(a.note)}</div>`:""}</div>
    <div class="ac"><button class="wp-btn sm ghost" onclick="wAttOpen('${a.id}')">عرض</button><button class="wp-btn sm ghost" onclick="wAttDownload('${a.id}')">تحميل</button>${canDel?`<button class="wp-btn sm dan danger" onclick="wAttDel('${a.id}')">حذف</button>`:""}</div>
  </div>`).join("")}</div>`).join("")+'</div>'}
function wAttB64(f){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>{const u=String(r.result||"");res(u.slice(u.indexOf(",")+1))};r.onerror=()=>rej(new Error("تعذّرت قراءة الملف"));r.readAsDataURL(f)})}
async function wAttPick(inp){
  const files=Array.from(inp.files||[]);inp.value="";const P=W.ui.editProj;if(!files.length||!P||!P.serverId||W.att.busy)return;
  if(!wNeedCo())return;const CO=wCo();if(P._co&&P._co!==CO)return wToast("المشروع ده مش تبع الشركة المفتوحة","err");if(!wCan("add"))return wToast("لا تملك صلاحية رفع مرفقات","err");
  const big=files.filter(f=>f.size>WIP_ATT_MAX);if(big.length)wToast("الملف "+big[0].name+" أكبر من 5 ميجا — ما اترفعش","err");
  const ok=files.filter(f=>f.size<=WIP_ATT_MAX&&f.size>0);if(!ok.length)return;
  W.att.busy=true;wipProjPaint();let n=0;
  try{for(const f of ok){const data=await wAttB64(f);
      const r=await sb.from("con_project_attachments").insert({company_id:CO,project_id:P.serverId,category:W.att.cat||"other",file_name:f.name,mime_type:f.type||"application/octet-stream",size:f.size,data,note:String(W.att.note||"").trim(),created_by:wUser()});
      if(r.error)throw r.error;n++}
    W.att.note="";wToast(n===1?"✓ تم رفع المرفق":"✓ تم رفع "+n+" مرفقات","ok");
    try{if(typeof audit==="function")audit("wip_attach","رفع "+n+" مرفق لمشروع "+(P.code||""))}catch(_){}
  }catch(e){console.error(e);wToast("تعذّر رفع المرفق: "+wErr(e),"err")}
  W.att.busy=false;await wAttLoad(P.serverId)}
async function wAttFetch(id){const r=await sb.from("con_project_attachments").select("file_name,mime_type,data,company_id").eq("id",id).single();if(r.error)throw r.error;const row=r.data||{};const co=wCo();if(co&&String(row.company_id)!==co)throw new Error("المرفق مش تبع الشركة المفتوحة");
  const bin=atob(row.data||""),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return {row,url:URL.createObjectURL(new Blob([u],{type:row.mime_type||"application/octet-stream"}))}}
async function wAttDownload(id){try{const {row,url}=await wAttFetch(id);const a=document.createElement("a");a.href=url;a.download=row.file_name||"مرفق";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000)}catch(e){wToast("تعذّر تنزيل المرفق: "+wErr(e),"err")}}
async function wAttOpen(id){const a=W.att.list.find(x=>String(x.id)===String(id));const m=String(a&&a.mime_type||"");
  if(!(m.includes("pdf")||m.indexOf("image/")===0))return wAttDownload(id);
  const w=window.open("","_blank");if(!w)return wToast("اسمح بفتح النوافذ المنبثقة لعرض المرفق","err");
  try{w.document.title=a&&a.file_name||"مرفق";w.document.body.innerHTML='<p style="font-family:sans-serif;text-align:center;margin-top:40px">⏳ جاري فتح المرفق…</p>'}catch(_){}
  try{const {url}=await wAttFetch(id);w.location.href=url;setTimeout(()=>URL.revokeObjectURL(url),60000)}catch(e){try{w.close()}catch(_){}wToast("تعذّر فتح المرفق: "+wErr(e),"err")}}
async function wAttDel(id){if(!wNeedCo())return;if(!wCan("delete"))return wToast("لا تملك صلاحية الحذف","err");const a=W.att.list.find(x=>String(x.id)===String(id));
  if(!await wConfirm("حذف المرفق «"+(a?a.file_name:"")+"»؟ الحذف نهائي.",{title:"حذف مرفق",ok:"حذف",danger:true}))return;
  try{const r=await sb.from("con_project_attachments").delete().eq("id",id);if(r.error)throw r.error;wToast("✓ اتحذف المرفق","ok")}catch(e){return wToast("تعذّر حذف المرفق: "+wErr(e),"err")}
  await wAttLoad(W.att.proj)}

/* ---------- شجرة البنود ---------- */
/* ---------- التقارير ---------- */
/* تكاليف مالهاش بند: مشتريات + مخزون + مستحق من غير بند (المستحق اللي له بند بيتحسب على بنده) */
function wRepExtras(pid,from,to){const l=pid?[wProjExtras(pid,from,to)]:(W.projects||[]).filter(p=>p.status!=="cancelled").map(p=>wProjExtras(p.serverId,from,to));const o={purTotal:0,invTotal:0,accTotal:0,n:0};l.forEach(x=>{const a=(x.acc||[]).filter(y=>!wItem(y.item));o.purTotal+=x.purTotal;o.invTotal+=x.invTotal;o.accTotal+=a.reduce((s,y)=>s+(Number(y.amount)||0),0);o.n+=x.pur.length+x.inv.length+a.length});o.total=o.purTotal+o.invTotal+o.accTotal;return o}
function wRepTable(pid,from,to,level,hideZero,withDrill,noLand){
  const p=pid?wProj(pid):null;
  const tx=W.txns.filter(t=>wCounts(t)&&!(wIsAccr(t)&&!wItem(t.cost_item_id))&&(!pid||String(t.project_id)===String(pid))&&(!from||String(t.txn_date)>=from)&&(!to||String(t.txn_date)<=to)&&(!noLand||!wIsLandItem(wItem(t.cost_item_id))));
  const budOf=id=>noLand&&wIsLandItem(wItem(id))?0:pid?wBudget(p,id):W.projects.reduce((a,pp)=>a+wBudget(pp,id),0);
  const grp=x=>x.is_group||W.items.some(y=>y.parent_code===x.code);
  const roll=wRollup(tx,budOf);
  const ex=wRepExtras(pid,from,to),accT=tx.filter(wIsAccr),anyAcc=accT.length>0,accRoll=wRollup(accT),accSum=accT.reduce((a,t)=>a+(Number(t.amount)||0),0)+ex.accTotal;
  const tot=tx.reduce((a,t)=>a+(Number(t.amount)||0),0)+ex.total;
  const totB=(pid?wBudgetTotal(p):W.projects.reduce((a,pp)=>a+wBudgetTotal(pp),0))-(noLand?W.items.filter(wIsLandItem).reduce((a,x)=>a+(pid?wBudget(p,x.id):W.projects.reduce((b,pp)=>b+wBudget(pp,x.id),0)),0):0);
  const anyBud=totB>0;
  const totAB=tx.reduce((a,t)=>a+(wBudget(wProj(t.project_id),t.cost_item_id)?(Number(t.amount)||0):0),0)+ex.total;
  const rows=W.items.filter(x=>x.level<=level&&!(noLand&&wIsLandItem(x))&&(!hideZero||(roll[x.code]&&(roll[x.code].act||roll[x.code].bud))));
  const genB=pid?Number(p&&p.generalBudget)||0:W.projects.reduce((a,pp)=>a+(Number(pp.generalBudget)||0),0);
  const contB=pid?Number(p&&p.contingencyBudget)||0:W.projects.reduce((a,pp)=>a+(Number(pp.contingencyBudget)||0),0);
  const exRow=ex.total?`<tr class="l1"><td style="white-space:nowrap">—</td><td>بدون بند <span class="wp-tag">مشتريات ${wN0(ex.purTotal)} · مخزون ${wN0(ex.invTotal)} · مستحق ${wN0(ex.accTotal)}</span></td>${anyBud?`<td class="n">${genB?wN(genB):"—"}</td>`:""}<td class="n">${wN(ex.total)}</td>${anyAcc||ex.accTotal?`<td class="n">${ex.accTotal?wN(ex.accTotal):"—"}</td>`:""}${anyBud?`<td class="n ${genB&&genB-ex.total<0?"neg":""}">${genB?wN(genB-ex.total):"—"}</td><td class="n">${genB?wPct(ex.total,genB).toFixed(1)+"%":"—"}</td>`:""}<td class="n">${wPs(ex.total,tot)}</td><td class="n">${ex.n}</td></tr>`:"";
  const contRow=contB?`<tr class="l1"><td style="white-space:nowrap">—</td><td>احتياطي / بند غير مستخدم <span class="wp-tag">موازنة بس</span></td><td class="n">${wN(contB)}</td><td class="n">—</td>${anyAcc||ex.accTotal?'<td class="n">—</td>':""}<td class="n">${wN(contB)}</td><td class="n">—</td><td class="n">—</td><td class="n">0</td></tr>`:"";
  return `<div class="wp-tw"><table class="wp-t wp-rep"><thead><tr><th>الكود</th><th>البند</th>${anyBud?'<th class="n">الموازنة</th>':""}<th class="n">التكلفة</th>${anyAcc||ex.accTotal?'<th class="n">منها مستحق</th>':""}${anyBud?'<th class="n">الفرق</th><th class="n">% الصرف</th>':""}<th class="n">% من الإجمالي</th><th class="n">حركات</th></tr></thead><tbody>
   ${rows.map(x=>{const r=roll[x.code]||{act:0,bud:0,ab:0,n:0};const diff=r.bud-r.act;const over=r.bud>0&&r.act>r.bud;
     return `<tr class="${grp(x)?"l"+Math.min(2,x.level):""}"><td style="white-space:nowrap">${"&nbsp;&nbsp;".repeat(x.level-1)}${wE(wCF(x.code))}</td><td>${wE(x.name)}${over?' <span class="wp-tag bad">تعدّى الموازنة</span>':""}</td>${anyBud?`<td class="n">${r.bud?wN(r.bud):"—"}</td>`:""}<td class="n">${withDrill&&r.n?`<a class="wp-link" onclick="wipDrill('${x.code}')">${wN(r.act)}</a>`:wN(r.act)}</td>${anyAcc||ex.accTotal?`<td class="n">${accRoll[x.code]?wN(accRoll[x.code].act):"—"}</td>`:""}${anyBud?`<td class="n ${r.bud&&diff<0?"neg":""}">${r.bud?wN(diff):"—"}</td><td class="n">${r.bud?wPct(r.act,r.bud).toFixed(1)+"%":"—"}</td>`:""}<td class="n">${wPs(r.act,tot)}</td><td class="n">${r.n||""}</td></tr>`}).join("")+exRow+contRow||`<tr><td colspan="8" class="wp-empty">لا توجد تكاليف في الفترة دي</td></tr>`}
   </tbody><tfoot><tr><td colspan="2">إجمالي ${p?wE(p.name):"كل المشاريع"}${noLand?" (بدون سعر الأرض)":""}</td>${anyBud?`<td class="n">${wN(totB)}</td>`:""}<td class="n">${wN(tot)}</td>${anyAcc||ex.accTotal?`<td class="n">${wN(accSum)}</td>`:""}${anyBud?`<td class="n ${totB-tot<0?"neg":""}">${wN(totB-tot)}</td><td class="n">${wPct(tot,totB).toFixed(1)}%</td>`:""}<td class="n">100%</td><td class="n">${tx.length+ex.n}</td></tr></tfoot></table></div>${anyBud?'<div class="wp-note">الفرق = الموازنة − الفعلي، ونسبة الصرف = الفعلي ÷ الموازنة، لنفس الصف. صف الأب = مجموع أبنائه، والإجمالي = مجموع الصفوف الرئيسية. صف «بدون بند» بيجمع فواتير المشتريات والصرف المخزني والتكاليف المستحقة المرتبطة بالمشروع، لأنهي ملهاش بند في الشجرة.</div>':""}`}
function wRSet(k,v){W.ui.rep[k]=v;wipRefresh()}
function wipRepItemsView(){
  const R=W.ui.rep,p=R.proj?wProj(R.proj):null;const inR=t=>(!R.proj||String(t.project_id)===String(R.proj))&&(!R.from||String(t.txn_date)>=R.from)&&(!R.to||String(t.txn_date)<=R.to);
  const sm=l=>l.reduce((a,t)=>a+(Number(t.amount)||0),0),isL=t=>wIsLandItem(wItem(t.cost_item_id));
  const tx=W.txns.filter(t=>wCounts(t)&&inR(t)&&!(wIsAccr(t)&&!wItem(t.cost_item_id))),ex=wRepExtras(R.proj,R.from,R.to);
  const tot=sm(tx)+ex.total,land=sm(tx.filter(isL)),acc=sm(tx.filter(t=>wIsAccr(t)&&(!R.noLand||!isL(t))))+ex.accTotal,pend=sm(W.txns.filter(t=>String(t.status||"")==="pending"&&inR(t)&&(!R.noLand||!isL(t))));
  return `<div class="wp-head"><h2>📊 تكلفة المشروع على البنود</h2><span class="sp"></span><button class="wp-btn ghost" onclick="wRepPrint()">🖨 طباعة / PDF</button><button class="wp-btn ghost" onclick="wRepXlsx()">⬇ Excel</button>
   <div class="sub">${p?wE((p.code||"")+" — "+p.name):"كل المشاريع"} — ${R.from||R.to?`من ${R.from?wD(R.from):"البداية"} إلى ${R.to?wD(R.to):"اليوم"}`:"كل الفترات"}. اضغط على أي رقم يفتح الحركات اللي وراه.</div></div>
  <div class="wp-filters no-print">
   <label class="wp-f"><span>المشروع</span><select class="wp-in" onchange="wRSet('proj',this.value)">${wProjOpts(R.proj,"كل المشاريع")}</select></label>
   <label class="wp-f"><span>من</span><input class="wp-in" type="date" value="${R.from}" onchange="wRSet('from',this.value)"></label>
   <label class="wp-f"><span>إلى</span><input class="wp-in" type="date" value="${R.to}" onchange="wRSet('to',this.value)"></label>
   <label class="wp-f"><span>المستوى</span><select class="wp-in" onchange="wRSet('level',+this.value)">${[1,2,4].map(l=>`<option value="${l}" ${R.level===l?"selected":""}>${["المجموعات الرئيسية","+ المجموعات الفرعية","","كل البنود"][l-1]}</option>`).join("")}</select></label>
   <label class="wp-f" style="min-width:auto"><span>&nbsp;</span><span style="display:flex;gap:6px;align-items:center;height:36px;font-size:12px"><input type="checkbox" ${R.hideZero?"checked":""} onchange="wRSet('hideZero',this.checked)"> إخفاء الصفري</span></label>
   <label class="wp-f" style="min-width:auto"><span>&nbsp;</span><span class="wp-land-ck"><input type="checkbox" ${R.noLand?"checked":""} onchange="wRSet('noLand',this.checked)"> بدون سعر الأرض</span></label></div>
  <div class="wp-kpis">${R.noLand?"":`<div class="wp-kpi"><div class="l">إجمالي التكلفة</div><div class="v">${wN(tot)}</div></div><div class="wp-kpi" style="--k:#c99724"><div class="l">الأرض</div><div class="v">${wN(land)}</div></div>`}<div class="wp-kpi" style="--k:#2e75b6"><div class="l">${R.noLand?"إجمالي التكلفة بدون سعر الأرض":"التطوير والمصروفات"}</div><div class="v">${wN(tot-land)}</div></div>${acc?`<div class="wp-kpi" style="--k:#b8871a"><div class="l">منها مستحق لسه ما اتدفعش</div><div class="v">${wN(acc)}</div></div>`:""}${pend?`<div class="wp-kpi" style="--k:#98a2b3"><div class="l">بانتظار الاعتماد (مش محسوب)</div><div class="v">${wN(pend)}</div></div>`:""}</div>
  <div id="wpRepBox">${wRepTable(R.proj,R.from,R.to,R.level,R.hideZero,true,!!R.noLand)}</div>`}
function wipDrill(code){const R=W.ui.rep,f=wItemByCode(code);const tx=W.txns.filter(t=>wCounts(t)&&(!R.proj||String(t.project_id)===String(R.proj))&&(!R.from||String(t.txn_date)>=R.from)&&(!R.to||String(t.txn_date)<=R.to)&&(()=>{const it=wItem(t.cost_item_id);if(!it||(R.noLand&&wIsLandItem(it)))return false;let q=it,g=0;while(q&&g++<9){if(q.code===code)return true;q=q.parent_code?wItemByCode(q.parent_code):null}return false})());
  wModal("حركات "+wE(code+" "+(f?f.name:"")),wRecent(tx,1000),'<button class="wp-btn ghost" onclick="wCloseModal()">إغلاق</button>',true)}
/* ===== [WIP-3] تقرير الصرف حسب المورد / المقاول ===== */
function wPartyRows(){
  const F=W.ui.pty||{};const m=new Map();
  const add=(name,kind,amt)=>{const k=String(name||"بدون مورد");const o=m.get(k)||{name:k,paid:0,acc:0,n:0};o[kind]+=amt;o.n+=1;m.set(k,o)};
  (W.txns||[]).forEach(t=>{if(F.proj&&String(t.project_id||"")!==String(F.proj))return;if(!wCounts(t))return;
    const d=String(t.txn_date||"").slice(0,10);if(F.from&&d<F.from)return;if(F.to&&d>F.to)return;
    const sup=(state.suppliers||[]).find(x=>String(x.id)===String(t.supplier_id||""));
    const nm=sup?sup.name:(t.party_name||"");const amt=Number(t.amount)||0;
    add(nm,String(t.status||"")==="accrued"?"acc":"paid",amt)});
  const rows=[...m.values()].sort((a,b)=>(b.paid+b.acc)-(a.paid+a.acc));
  const tot=rows.reduce((a,x)=>({paid:a.paid+x.paid,acc:a.acc+x.acc,n:a.n+x.n}),{paid:0,acc:0,n:0});
  return {rows:rows,tot:tot};
}
function wipRepPartyView(){
  const F=W.ui.pty||(W.ui.pty={proj:"",from:"",to:""});const d=wPartyRows(),tot=d.tot,all=tot.paid+tot.acc;
  return `<div class="wp-head"><h2>🏷 الصرف حسب المورد / المقاول</h2><span class="sp"></span><button class="wp-btn ghost" onclick="wPartyPrint()">🖨 طباعة / PDF</button><button class="wp-btn ghost" onclick="wPartyXlsx()">⬇ Excel</button>
   <div class="sub">كل مبلغ اتصرف أو اتستحق على المشاريع مجمّع بالمورد. اللي مش مربوط بدليل الموردين بيتجمع بالاسم المكتوب.</div></div>
  <div class="wp-filters no-print">
   <label class="wp-f"><span>المشروع</span><select class="wp-in" onchange="W.ui.pty.proj=this.value;wipRefresh()">${wProjOpts(F.proj,"كل المشاريع")}</select></label>
   <label class="wp-f"><span>من</span><input class="wp-in" type="date" value="${F.from||""}" onchange="W.ui.pty.from=this.value;wipRefresh()"></label>
   <label class="wp-f"><span>إلى</span><input class="wp-in" type="date" value="${F.to||""}" onchange="W.ui.pty.to=this.value;wipRefresh()"></label>
  </div>
  <div class="wp-kpis"><div class="wp-kpi"><div class="l">إجمالي المدفوع</div><div class="v">${wN(tot.paid)}</div></div><div class="wp-kpi" style="--k:#b8871a"><div class="l">إجمالي المستحق</div><div class="v">${wN(tot.acc)}</div></div><div class="wp-kpi" style="--k:#2e75b6"><div class="l">الإجمالي</div><div class="v">${wN(all)}</div></div></div>
  <div id="wpPartyBox"><div class="wp-tw"><table class="wp-t"><thead><tr><th>المورد / المقاول</th><th class="n">مدفوع</th><th class="n">مستحق</th><th class="n">الإجمالي</th><th class="n">% من الإجمالي</th><th class="n">حركات</th></tr></thead><tbody>
   ${d.rows.map(x=>`<tr><td>${wE(x.name)}</td><td class="n">${wN(x.paid)}</td><td class="n">${x.acc?wN(x.acc):"—"}</td><td class="n"><b>${wN(x.paid+x.acc)}</b></td><td class="n">${wPs(x.paid+x.acc,all)}</td><td class="n">${x.n}</td></tr>`).join("")||'<tr><td colspan="6" class="wp-empty">لا توجد حركات في الفترة دي</td></tr>'}
  </tbody><tfoot><tr><td>الإجمالي</td><td class="n">${wN(tot.paid)}</td><td class="n">${wN(tot.acc)}</td><td class="n">${wN(all)}</td><td class="n">100%</td><td class="n">${tot.n}</td></tr></tfoot></table></div></div>`;
}
function wPartyPrint(){const F=W.ui.pty||{};const b=document.getElementById("wpPartyBox");if(!b)return;
  const css='<style>.wp-t{width:100%;border-collapse:collapse;font-size:11.5px}.wp-t th{background:#1f4e79;color:#fff;padding:6px;border:1px solid #163a5c}.wp-t td{padding:5px 6px;border:1px solid #d9e1ea}.wp-t td.n,.wp-t th.n{text-align:left;direction:ltr}.wp-t tfoot td{background:#e8eef5;font-weight:800}</style>';
  const body=css+'<div style="font-size:12px;color:#555;margin-bottom:10px">'+((F.from||F.to)?('من '+(F.from||"البداية")+' إلى '+(F.to||"اليوم")):'كل الفترات')+'</div>'+b.innerHTML;
  if(typeof glRptPrintWin==="function"&&typeof glRptPrintDoc==="function")glRptPrintWin(glRptPrintDoc("الصرف حسب المورد / المقاول",body));else{const w=window.open("","_blank");if(!w)return;w.document.write('<html dir="rtl"><body>'+body+'</body></html>');w.document.close();w.print()}}
function wPartyXlsx(){const b=document.getElementById("wpPartyBox");if(!b)return;if(typeof glRptXlsx==="function")glRptXlsx("الصرف حسب المورد / المقاول",b.innerHTML,"الصرف_حسب_المورد");else wToast("مكتبة Excel غير محمّلة","err")}
/* ===== [WIP-4] تقرير تكلفة المشاريع شهريًا (مشروع × شهر) ===== */
function wMonthList(year){const out=[];for(let m=1;m<=12;m++)out.push(String(year)+"-"+String(m).padStart(2,"0"));return out}
function wMonthCost(pid,ym){
  let v=0;
  (W.txns||[]).forEach(t=>{if(String(t.project_id||"")!==String(pid))return;if(!wCounts(t))return;if(String(t.txn_date||"").slice(0,7)!==ym)return;v+=Number(t.amount)||0});
  (W.purs||[]).forEach(r=>{if(String(r.status||"")!=="posted")return;const d=r.data||{};if(String(d.projectId||"")!==String(pid))return;const row=wPurDoc(r,d);if(String(row.date).slice(0,7)!==ym)return;v+=row.amount});
  (W.invLinks||[]).forEach(x=>{if(!x||String(x.status||"")!=="posted")return;if(String(x.project_id||"")!==String(pid))return;const row=wInvDoc(x);if(String(row.date).slice(0,7)!==ym)return;v+=row.amount});
  return v;
}
function wipRepMonthView(){
  const F=W.ui.mon||(W.ui.mon={year:String(new Date().getFullYear()),proj:""});
  const months=wMonthList(F.year);
  const ps=(W.projects||[]).filter(p=>p.status!=="cancelled"&&(!F.proj||String(p.serverId)===String(F.proj)));
  const grid=ps.map(p=>{const cells=months.map(m=>wMonthCost(p.serverId,m));return {p:p,cells:cells,total:cells.reduce((a,b)=>a+b,0)}});
  const colTot=months.map((m,i)=>grid.reduce((a,r)=>a+r.cells[i],0));
  const grand=colTot.reduce((a,b)=>a+b,0);
  const yrs=[];for(let y=new Date().getFullYear();y>=new Date().getFullYear()-4;y--)yrs.push(String(y));
  return `<div class="wp-head"><h2>📅 تكلفة المشاريع شهريًا</h2><span class="sp"></span><button class="wp-btn ghost" onclick="wMonPrint()">🖨 طباعة / PDF</button><button class="wp-btn ghost" onclick="wMonXlsx()">⬇ Excel</button>
   <div class="sub">كل شهر بيمجمع صرف المشروع المدفوع والمستحق وفواتير المشتريات والمخزون المصروف. المشاريع الملغية مش داخلة.</div></div>
  <div class="wp-filters no-print">
   <label class="wp-f"><span>السنة</span><select class="wp-in" onchange="W.ui.mon.year=this.value;wipRefresh()">${yrs.map(y=>`<option value="${y}" ${F.year===y?"selected":""}>${y}</option>`).join("")}</select></label>
   <label class="wp-f"><span>المشروع</span><select class="wp-in" onchange="W.ui.mon.proj=this.value;wipRefresh()">${wProjOpts(F.proj,"كل المشاريع")}</select></label>
  </div>
  <div id="wpMonBox"><div class="wp-tw"><table class="wp-t"><thead><tr><th>المشروع</th>${months.map(m=>`<th class="n">${m.slice(5)}</th>`).join("")}<th class="n">الإجمالي</th></tr></thead><tbody>
  ${grid.map(r=>`<tr><td>${wE((r.p.code||"")+" "+(r.p.name||""))}</td>${r.cells.map((c,i)=>`<td class="n">${c?wN0(c):"—"}</td>`).join("")}<td class="n"><b>${wN0(r.total)}</b></td></tr>`).join("")||'<tr><td colspan="14" class="wp-empty">لا توجد مشاريع</td></tr>'}
  </tbody><tfoot><tr><td>الإجمالي</td>${colTot.map(c=>`<td class="n">${c?wN0(c):"—"}</td>`).join("")}<td class="n">${wN0(grand)}</td></tr></tfoot></table></div></div>`;
}
function wMonPrint(){const F=W.ui.mon||{};const b=document.getElementById("wpMonBox");if(!b)return;
  const css='<style>.wp-t{width:100%;border-collapse:collapse;font-size:10.5px}.wp-t th{background:#1f4e79;color:#fff;padding:5px;border:1px solid #163a5c}.wp-t td{padding:4px 5px;border:1px solid #d9e1ea}.wp-t td.n,.wp-t th.n{text-align:left;direction:ltr}.wp-t tfoot td{background:#e8eef5;font-weight:800}</style>';
  const body=css+'<div style="font-size:12px;color:#555;margin-bottom:10px">سنة '+F.year+'</div>'+b.innerHTML;
  if(typeof glRptPrintWin==="function"&&typeof glRptPrintDoc==="function")glRptPrintWin(glRptPrintDoc("تكلفة المشاريع شهريًا",body));else{const w=window.open("","_blank");if(!w)return;w.document.write('<html dir="rtl"><body>'+body+'</body></html>');w.document.close();w.print()}}
function wMonXlsx(){const b=document.getElementById("wpMonBox");if(!b)return;if(typeof glRptXlsx==="function")glRptXlsx("تكلفة المشاريع شهريًا",b.innerHTML,"تكلفة_المشاريع_شهريا");else wToast("مكتبة Excel غير محمّلة","err")}
/* ===== [WIP-6] خطة الصرف الشهرية + تقرير الموازنة الزمنية مقابل الفعلي ===== */
function wPlanSet(k,v){const P=W.ui.editProj;if(!P)return;P.budgetPlan=P.budgetPlan||{};const n=Number(String(v).replace(/,/g,""))||0;if(n)P.budgetPlan[k]=n;else delete P.budgetPlan[k]}
function wPlanYears(p){const out=[];const y1=p&&p.startDate?Number(String(p.startDate).slice(0,4)):new Date().getFullYear();const y2=p&&p.endDate?Number(String(p.endDate).slice(0,4)):y1;for(let y=y1;y<=Math.min(y1+5,y2||y1);y++)out.push(String(y));return out.length?out:[String(new Date().getFullYear())]}
function wPlanRows(p){const years=wPlanYears(p);const rows=[];years.forEach(y=>{for(let m=1;m<=12;m++){const k=y+"-"+String(m).padStart(2,"0");rows.push({k:k,y:y,m:m,v:Number((p.budgetPlan||{})[k])||0})}});return rows}
function wipRepPlanView(){
  const F=W.ui.plan||(W.ui.plan={proj:"",year:String(new Date().getFullYear())});
  const ps=(W.projects||[]).filter(p=>p.status!=="cancelled");
  const pid=F.proj||((ps[0]||{}).serverId||"");
  const p=wProj(pid);
  if(!p)return '<div class="wp-empty">لا توجد مشاريع</div>';
  const months=wMonthList(F.year);let cp=0,ca=0;
  const rows=months.map(m=>{const plan=Number((p.budgetPlan||{})[m])||0;const act=wMonthCost(p.serverId,m);cp+=plan;ca+=act;
    return {m:m,plan:plan,act:act,cp:cp,ca:ca,diff:plan-act,cdiff:cp-ca}});
  const tp=cp,ta=ca;
  return `<div class="wp-head"><h2>📈 الموازنة الزمنية مقابل الفعلي</h2><span class="sp"></span><button class="wp-btn ghost" onclick="wPlanPrint()">🖨 طباعة / PDF</button><button class="wp-btn ghost" onclick="wPlanXlsx()">⬇ Excel</button>
   <div class="sub">الخطة الشهرية بتتكتب من ملف المشروع ← تبويب «الموازنة على البنود». التراكمي بيوريك إنت متقدم على الخطة ولا متأخر.</div></div>
  <div class="wp-filters no-print">
   <label class="wp-f"><span>المشروع</span><select class="wp-in" onchange="W.ui.plan.proj=this.value;wipRefresh()">${ps.map(x=>`<option value="${wE(x.serverId)}" ${String(pid)===String(x.serverId)?"selected":""}>${wE((x.code||"")+" "+(x.name||""))}</option>`).join("")}</select></label>
   <label class="wp-f"><span>السنة</span><select class="wp-in" onchange="W.ui.plan.year=this.value;wipRefresh()">${wPlanYears(p).map(y=>`<option value="${y}" ${F.year===y?"selected":""}>${y}</option>`).join("")}</select></label>
  </div>
  <div class="wp-kpis"><div class="wp-kpi"><div class="l">خطة السنة</div><div class="v">${wN(tp)}</div></div><div class="wp-kpi" style="--k:#2e75b6"><div class="l">الفعلي</div><div class="v">${wN(ta)}</div></div><div class="wp-kpi" style="--k:${tp-ta<0?"#c0392b":"#1f7a4c"}"><div class="l">الفرق التراكمي</div><div class="v">${wN(tp-ta)}</div><div class="h">${tp?wPct(ta,tp).toFixed(1)+"% من خطة السنة":"مفيش خطة للسنة دي"}</div></div></div>
  <div id="wpPlanBox"><div class="wp-tw"><table class="wp-t"><thead><tr><th>الشهر</th><th class="n">خطة الشهر</th><th class="n">فعلي الشهر</th><th class="n">فرق الشهر</th><th class="n">خطة تراكمية</th><th class="n">فعلي تراكمي</th><th class="n">فرق تراكمي</th></tr></thead><tbody>
   ${rows.map(r=>`<tr><td>${r.m}</td><td class="n">${r.plan?wN0(r.plan):"—"}</td><td class="n">${r.act?wN0(r.act):"—"}</td><td class="n ${r.plan&&r.plan-r.act<0?"neg":""}">${r.plan?wN0(r.diff):"—"}</td><td class="n">${r.cp?wN0(r.cp):"—"}</td><td class="n">${r.ca?wN0(r.ca):"—"}</td><td class="n ${r.cp&&r.cdiff<0?"neg":""}">${r.cp?wN0(r.cdiff):"—"}</td></tr>`).join("")}
  </tbody><tfoot><tr><td>الإجمالي</td><td class="n">${wN0(tp)}</td><td class="n">${wN0(ta)}</td><td class="n">${wN0(tp-ta)}</td><td class="n">—</td><td class="n">—</td><td class="n">—</td></tr></tfoot></table></div></div>`;
}
function wPlanPrint(){const F=W.ui.plan||{};const b=document.getElementById("wpPlanBox");if(!b)return;
  const css='<style>.wp-t{width:100%;border-collapse:collapse;font-size:11.5px}.wp-t th{background:#1f4e79;color:#fff;padding:6px;border:1px solid #163a5c}.wp-t td{padding:5px 6px;border:1px solid #d9e1ea}.wp-t td.n,.wp-t th.n{text-align:left;direction:ltr}.wp-t tfoot td{background:#e8eef5;font-weight:800}.neg{color:#c0392b}</style>';
  const body=css+'<div style="font-size:12px;color:#555;margin-bottom:10px">سنة '+F.year+'</div>'+b.innerHTML;
  if(typeof glRptPrintWin==="function"&&typeof glRptPrintDoc==="function")glRptPrintWin(glRptPrintDoc("الموازنة الزمنية مقابل الفعلي",body));else{const w=window.open("","_blank");if(!w)return;w.document.write('<html dir="rtl"><body>'+body+'</body></html>');w.document.close();w.print()}}
function wPlanXlsx(){const b=document.getElementById("wpPlanBox");if(!b)return;if(typeof glRptXlsx==="function")glRptXlsx("الموازنة الزمنية مقابل الفعلي",b.innerHTML,"الموازنة_الزمنية");else wToast("مكتبة Excel غير محمّلة","err")}
/* ===== [WIP-7] توزيع مصاريف مشتركة على المشاريع ===== */
function wipAllocState(){
  if(!W.ui.alloc)W.ui.alloc={date:wToday(),desc:"",amount:"",account:"",basis:"equal",rows:{},note:""};
  return W.ui.alloc;
}
function wAllocProjects(){return (W.projects||[]).filter(p=>p.status!=="cancelled"&&p.status!=="closed")}
function wAllocWeights(){
  const A=wipAllocState();const ps=wAllocProjects();
  const w={};ps.forEach(p=>{
    let v=0;
    if(A.basis==="area")v=Number(p.areaFeddan)||Number(p.areaM2)||0;
    else if(A.basis==="budget")v=wBudgetTotal(p);
    else if(A.basis==="manual")v=Number(A.rows[p.serverId])||0;
    else v=1;
    w[p.serverId]=v;
  });
  return w;
}
function wAllocShares(){
  const A=wipAllocState();const ps=wAllocProjects();const w=wAllocWeights();
  const sel=ps.filter(p=>A.rows["sel:"+p.serverId]!==false);
  const totW=sel.reduce((a,p)=>a+(w[p.serverId]||0),0);
  const amt=Number(A.amount)||0;
  const out=[];let acc=0;
  sel.forEach((p,i)=>{const share=totW>0?Math.round(amt*(w[p.serverId]||0)/totW*100)/100:(i===sel.length-1?amt:0);
    acc=Math.round((acc+share)*100)/100;out.push({p:p,w:w[p.serverId]||0,share:share})});
  if(out.length&&totW>0&&Math.abs(acc-amt)>0.005){out[out.length-1].share=Math.round((out[out.length-1].share+(amt-acc))*100)/100}
  return {rows:out,totW:totW,amt:amt};
}
function wipAllocView(){
  const A=wipAllocState();const S=wAllocShares();
  const accs=(typeof wLeafAccs==="function"?wLeafAccs():[]).filter(a=>a.account_type==="expense"||a.account_type==="cost");
  return `<div class="wp-head"><h2>🧮 توزيع مصاريف مشتركة</h2><span class="sp"></span>${wCan("add")?'<button class="wp-btn gold" onclick="wipAllocSave()">✓ توزيع على المشاريع</button>':""}
   <div class="sub">مصروف واحد (إيجار، إدارة، تمويل) بيتوزع على أكتر من مشروع كتكلفة مستحقة — من غير قيد جديد، القيد الأصلي بيفضل زي ما هو.</div></div>
  <div class="wp-form" style="max-width:1000px">
   <label class="wp-f"><span>التاريخ</span><input class="wp-in" type="date" value="${A.date}" onchange="wipAllocSet('date',this.value)"></label>
   <label class="wp-f"><span>المبلغ الإجمالي</span><input class="wp-in" inputmode="decimal" value="${wE(A.amount)}" oninput="wipAllocSet('amount',this.value.replace(/,/g,''))" placeholder="0.00"></label>
   <label class="wp-f full"><span>البيان</span><input class="wp-in" value="${wE(A.desc)}" oninput="wipAllocSet('desc',this.value)" placeholder="مثال: إيجار مكتب أكتوبر"></label>
   <label class="wp-f"><span>أساس التوزيع</span><select class="wp-in" onchange="wipAllocSet('basis',this.value)">
     ${[["equal","بالتساوي"],["area","حسب المساحة"],["budget","حسب الموازنة"],["manual","يدوي (وزن)"]].map(x=>`<option value="${x[0]}" ${A.basis===x[0]?"selected":""}>${x[1]}</option>`).join("")}</select></label>
   <label class="wp-f"><span>حساب المصروف (اختياري — للربط التحليلي)</span><select class="wp-in" onchange="wipAllocSet('account',this.value)"><option value="">— بدون —</option>${accs.map(a=>`<option value="${wE(a.id)}" ${String(A.account)===String(a.id)?"selected":""}>${wE(a.account_code+" "+a.account_name)}</option>`).join("")}</select></label>
  </div>
  <div class="wp-tw" style="margin-top:10px"><table class="wp-t"><thead><tr><th>توزيع</th><th>المشروع</th><th class="n">الوزن</th><th class="n">النصيب</th><th class="n">% من الإجمالي</th></tr></thead><tbody>
  ${wAllocProjects().map(p=>{const r=S.rows.find(x=>String(x.p.serverId)===String(p.serverId));const on=A.rows["sel:"+p.serverId]!==false;
    return `<tr><td><input type="checkbox" ${on?"checked":""} onchange="wipAllocSel('${p.serverId}',this.checked)"></td><td>${wE((p.code||"")+" "+(p.name||""))}</td><td class="n">${A.basis==="manual"?`<input class="wp-in" style="height:30px;width:90px;direction:ltr;text-align:right" inputmode="decimal" value="${wE(A.rows[p.serverId]||"")}" oninput="wipAllocSet('rows','${p.serverId}',this.value)">`:(r?wN0(r.w):"—")}</td><td class="n">${r?wN(r.share):"—"}</td><td class="n">${r&&S.amt?wPs(r.share,S.amt):"—"}</td></tr>`}).join("")||'<tr><td colspan="5" class="wp-empty">لا توجد مشاريع مفتوحة</td></tr>'}
  </tbody><tfoot><tr><td colspan="3">الإجمالي</td><td class="n">${wN(S.rows.reduce((a,x)=>a+x.share,0))}</td><td class="n">100%</td></tr></tfoot></table></div>
  <div class="wp-note">التوزيع بيسجل تكلفة «مستحقة» على كل مشروع (بدون قيد). لو عايز ترحّل قيد، اعمله من سند الصرف الأصلي واربط المشاريع من هناك.</div>`;
}
function wipAllocSet(k,v,v2){const A=wipAllocState();if(k==="rows"){A.rows[v]=v2}else{A[k]=v}wipRefresh()}
function wipAllocSel(pid,on){const A=wipAllocState();A.rows["sel:"+pid]=!!on;wipRefresh()}
async function wipAllocSave(){
  const A=wipAllocState();if(!wNeedCo())return;const CO=wCo();
  const amt=Math.round((Number(A.amount)||0)*100)/100;
  if(!(amt>0))return wToast("اكتب المبلغ","err");if(!A.date)return wToast("اختار التاريخ","err");if(!String(A.desc||"").trim())return wToast("اكتب البيان","err");
  const S=wAllocShares();if(!S.rows.length)return wToast("اختار مشروع واحد على الأقل","err");
  if(!wCan("add"))return wToast("لا تملك صلاحية الإضافة","err");
  const acc=(typeof wAcc==="function"?wAcc(A.account):null);
  const batch="ALC-"+Date.now().toString(36).toUpperCase();
  try{
    for(const r of S.rows){
      const txnNo=await wNextTxnNo();
      const row={company_id:CO,project_id:r.p.serverId,txn_no:txnNo,txn_date:A.date,cost_item_id:null,amount:r.share,description:"توزيع مصاريف مشتركة — "+String(A.desc).trim()+" ("+batch+")",source:"alloc",status:"accrued",payment_type:"accrual",party_name:acc?acc.account_name:null};
      const ins=await sb.from("con_project_txns").insert(row).select("*").single();
      if(ins.error)throw ins.error;W.txns.push(ins.data);
    }
    try{if(typeof audit==="function")audit("wip_alloc","توزيع مصاريف مشتركة "+wN(amt)+" على "+S.rows.length+" مشروع — "+batch)}catch(_){}
    W.ui.alloc=null;wToast("✓ اتوزع "+wN(amt)+" على "+S.rows.length+" مشروع ("+batch+")","ok");wipRefresh();
  }catch(e){console.error(e);wToast("تعذّر التوزيع: "+wErr(e),"err")}
}
/* ===== [WIP-8] إقفال المشروع وتحويل التكلفة ===== */
function wipCloseOpen(id){
  const p=wProj(id);if(!p)return;
  if(!wCan("edit"))return wToast("لا تملك صلاحية الإقفال","err");
  if(String(p.status||"")==="closed")return wToast("المشروع مقفول بالفعل","err");
  const s=wProjStats(p);
  const accs=(typeof wLeafAccs==="function"?wLeafAccs():[]);
  wModal("🔒 إقفال المشروع — "+wE(p.name||""),`
   <div class="wp-alert info">الإقفال بيوقف الصرف على المشروع وبيحوّل تكلفته من حساب المشروع تحت التنفيذ لحساب الأصل/المخزون بقيد واحد. مفيش صرف جديد بعد الإقفال.</div>
   <div class="wp-kpis"><div class="wp-kpi"><div class="l">إجمالي التكلفة</div><div class="v">${wN(s.total)}</div></div><div class="wp-kpi"><div class="l">منها مستحق غير مدفوع</div><div class="v">${wN(s.extras.accTotal)}</div></div></div>
   ${s.extras.accTotal>0.005?'<div class="wp-alert bad">فيه تكاليف مستحقة لسه ما اتدفعتش. الأنسب تسددها الأول قبل الإقفال — لو كملت، المبلغ هيتحوّل ضمن التكلفة.</div>':""}
   <div class="wp-form" style="margin-top:8px">
    <label class="wp-f full"><span>الحساب اللي هتتحول له التكلفة (أصل ثابت / مخزون عقاري)</span><select class="wp-in" id="wcTarget"><option value="">— اختار الحساب —</option>${accs.map(a=>`<option value="${wE(a.id)}">${wE(a.account_code+" "+a.account_name)}</option>`).join("")}</select></label>
    <label class="wp-f"><span>تاريخ الإقفال</span><input class="wp-in" type="date" id="wcDate" value="${wToday()}"></label>
    <label class="wp-f"><span>الغرض عند الإقفال</span><select class="wp-in" id="wcPurpose">${[["sale","بيع (مخزون عقاري)"],["own","استخدام ذاتي (أصل ثابت)"],["rent","إيجار (استثمار عقاري)"]].map(x=>`<option value="${x[0]}" ${String(p.purpose||"")===x[0]?"selected":""}>${x[1]}</option>`).join("")}</select></label>
   </div>`,
   `<button class="wp-btn pri" id="wcGo" onclick="wipCloseDo('${p.serverId}')">🔒 إقفال وترحيل القيد</button><button class="wp-btn ghost" onclick="wCloseModal()">إلغاء</button>`);
}
async function wipCloseDo(id){
  const p=wProj(id);if(!p||!wNeedCo())return;const CO=wCo();
  const target=String((document.getElementById("wcTarget")||{}).value||"");
  const date=String((document.getElementById("wcDate")||{}).value||"");
  const purpose=String((document.getElementById("wcPurpose")||{}).value||"");
  if(!target)return wToast("اختار حساب التحويل","err");if(!date)return wToast("اختار تاريخ الإقفال","err");
  if(!p.wipAccountId||!wAcc(p.wipAccountId))return wToast("المشروع مش مربوط بحساب تحت التنفيذ","err");
  if(String(target)===String(p.wipAccountId))return wToast("حساب التحويل هو نفس حساب المشروع","err");
  const s=wProjStats(p);const amt=Math.round((Number(s.total)||0)*100)/100;
  if(!(amt>0))return wToast("مفيش تكلفة تتحول","err");
  const j=(W.journals||[]).find(x=>x.is_active!==false);if(!j)return wToast("مفيش يومية متاحة","err");
  const per=(typeof wPeriodFor==="function")?wPeriodFor(date):null;
  const who=wUser();let entry=null,posted=false;
  const btn=document.getElementById("wcGo");if(btn){btn.disabled=true;btn.textContent="⏳ جاري الترحيل…"}
  try{
    const entryNo=await wNextEntryNo(date);
    const desc="إقفال مشروع "+(p.code||p.no||"")+" — "+(p.name||"")+" — تحويل التكلفة";
    const er=await sb.from("gl_entries").insert({company_id:CO,entry_no:entryNo,journal_id:j.id,fiscal_year_id:per?per.fiscal_year_id:null,period_id:per?per.id:null,entry_date:date,document_date:date,description:desc,status:"draft",currency_code:"EGP",exchange_rate:1,total_debit:amt,total_credit:amt}).select("*").single();
    if(er.error)throw er.error;entry=er.data;
    const lr=await sb.from("gl_entry_lines").insert([
      {company_id:CO,entry_id:entry.id,line_no:1,account_id:target,description:desc,debit:amt,credit:0,project_id:p.serverId},
      {company_id:CO,entry_id:entry.id,line_no:2,account_id:p.wipAccountId,description:desc,debit:0,credit:amt,project_id:p.serverId}]).select("id");
    if(lr.error)throw lr.error;
    const pr=await sb.rpc("gl_post_entry_authorized",{p_entry_id:entry.id});if(pr.error)throw pr.error;posted=true;
    try{await sb.from("gl_posting_sources").insert({company_id:CO,entry_id:entry.id,source_system:"مشاريع تحت التنفيذ",source_ref:"CLOSE-"+String(p.code||p.id),source_table:"con_projects",source_id:String(p.serverId),source_event:"close"})}catch(_){}
    const rec=Object.assign({},p,{status:"closed",purpose:purpose||p.purpose||"",closedAt:date,closeEntryId:entry.id,closeEntryNo:entryNo,closeAmount:amt});
    if(typeof igSyncPush==="function"){await igSyncPush("conProjects",rec)}else{const body={data:Object.assign({},rec),updated_at:new Date().toISOString()};delete body.data.serverId;Object.keys(body.data).forEach(k=>{if(k[0]==="_")delete body.data[k]});const r=await sb.from("con_projects").update(body).eq("id",p.serverId);if(r.error)throw r.error}
    const live=(state.conProjects||[]).find(x=>String(x.serverId)===String(p.serverId));if(live)Object.assign(live,rec);
    Object.assign(p,rec);
    try{if(typeof audit==="function")audit("wip_close","إقفال مشروع "+(p.code||"")+" بمبلغ "+wN(amt)+" — قيد "+entryNo)}catch(_){}
    wCloseModal();wToast("✓ اتقفل المشروع واتحوّلت التكلفة بقيد "+entryNo,"ok");wipLoad(true).then(()=>wipRefresh());
  }catch(e){
    console.error(e);
    if(entry){try{if(posted)await sb.rpc("gl_unpost_entry_authorized",{p_entry_id:entry.id})}catch(_){}try{await sb.from("gl_entry_lines").delete().eq("entry_id",entry.id);await sb.from("gl_entries").delete().eq("id",entry.id).eq("status","draft")}catch(_){}}
    wToast("تعذّر الإقفال: "+wErr(e),"err");
  }finally{if(btn&&document.body.contains(btn)){btn.disabled=false;btn.textContent="🔒 إقفال وترحيل القيد"}}
}
function wRepTitle(){const R=W.ui.rep,p=R.proj?wProj(R.proj):null;return "تقرير تكلفة المشروع على البنود — "+(p?(p.code||"")+" "+p.name:"كل المشاريع")+(R.noLand?" (بدون سعر الأرض)":"")}
function wRepClean(){const b=document.querySelector("#wpRepBox table");if(!b)return"";const c=b.cloneNode(true);c.querySelectorAll("a").forEach(a=>a.replaceWith(document.createTextNode(a.textContent)));c.querySelectorAll(".wp-tag").forEach(t=>t.remove());return c.outerHTML}
function wRepPrint(){const R=W.ui.rep;const co=(()=>{try{return (state.settings&&state.settings.companyName)||document.title}catch(e){return""}})();
  const css=`<style>.wp-t{width:100%!important;border-collapse:collapse;font-size:14px}.wp-t th{background:#13294b!important;color:#fff!important;padding:9px 6px;border:1px solid #13294b;font-size:14px;text-align:center!important}.wp-t td{padding:7px 9px;border:1px solid #d5deeb}.wp-t td.n,.wp-t th.n{text-align:center!important;direction:ltr}.wp-t td.n{font-weight:800;font-size:15px;white-space:nowrap}.wp-t tr.l1 td{background:#cfe0f5!important;font-weight:800;font-size:15.5px}.wp-t tr.l2 td{background:#eef4fc!important;font-weight:700}.wp-t tfoot td{background:#13294b!important;color:#fff!important;font-weight:800;font-size:16.5px;text-align:center;padding:11px 8px}.wp-t tfoot{display:table-row-group}.wp-t tr{break-inside:avoid}.wp-t,.wp-t *{-webkit-print-color-adjust:exact;print-color-adjust:exact}.neg{color:#c0392b}h1{font-size:18px;margin:0 0 4px;color:#1f4e79}.meta{color:#555;font-size:12px;margin-bottom:10px}</style>`;
  const body=`${css}<div class="meta">${R.from||R.to?`الفترة من ${R.from?wDt(R.from):"البداية"} إلى ${R.to?wDt(R.to):"اليوم"}`:"كل الفترات"}</div>${wRepClean()}`;
  if(typeof glRptPrintWin==="function"&&typeof glRptPrintDoc==="function")glRptPrintWin(glRptPrintDoc(wRepTitle(),body));else{const w=window.open("","_blank");if(!w)return;w.document.write(`<html dir="rtl"><body>${body}</body></html>`);w.document.close();w.print()}}
function wRepXlsx(){if(typeof glRptXlsx==="function")glRptXlsx(wRepTitle(),wRepClean(),"تكلفة_المشروع_على_البنود");else wToast("مكتبة Excel غير محمّلة","err")}
function wCrossData(){
  const R=W.ui.cross||(W.ui.cross={noLand:false}),lvl=W.ui.crossLevel||2;
  const base=t=>wCounts(t)&&(!R.noLand||!wIsLandItem(wItem(t.cost_item_id)));
  const sum=l=>l.reduce((a,t)=>a+(Number(t.amount)||0),0);
  const ps=W.projects.filter(p=>p.status!=="cancelled").map(p=>{const tx=W.txns.filter(t=>base(t)&&String(t.project_id)===String(p.serverId));const e=wProjExtras(p.serverId),ext=e.purTotal+e.invTotal;return {p:p,name:p.name||p.code||p.no||"مشروع بدون اسم",code:p.code||p.no||"",tx:tx,ext:ext,acc:sum(tx.filter(wIsAccr)),roll:wRollup(tx),tot:sum(tx)+ext,land:sum(tx.filter(t=>wIsLandItem(wItem(t.cost_item_id))))}}).filter(x=>x.tx.length||x.ext).sort((a,b)=>String(a.code).localeCompare(String(b.code),undefined,{numeric:true}));
  const val=(x,c)=>(x.roll[c]&&x.roll[c].act)||0;
  const rows=W.items.filter(x=>x.level<=lvl&&!(R.noLand&&wIsLandItem(x))&&ps.some(p=>val(p,x.code)));
  const none=ps.map(p=>p.ext+sum(p.tx.filter(t=>!wItem(t.cost_item_id))));
  return {R:R,lvl:lvl,ps:ps,rows:rows,val:val,none:none,tot:ps.reduce((a,x)=>a+x.tot,0)};
}
function wCrossTable(D,print){
  const {ps,rows,val}=D,grp=x=>x.is_group||W.items.some(y=>y.parent_code===x.code),z=v=>v?wN(v):"—";
  const c=print?"ptx-a":"n";
  const line=(cls,code,name,vals)=>`<tr class="${cls}"><td class="${print?"ptx-nw":""}">${code}</td><td class="ptx-r">${name}</td>${vals.map(v=>`<td class="${c}">${z(v)}</td>`).join("")}<td class="${c} cx-sum">${z(vals.reduce((a,b)=>a+b,0))}</td></tr>`;
  const w=Math.max(12,Math.floor(62/(ps.length+1)));
  return `<table class="${print?"ptx cx":"wp-t wp-rep cx"}" id="wpCross">${print?`<colgroup><col style="width:9%"><col style="width:${Math.max(18,91-w*(ps.length+1))}%">${ps.map(()=>`<col style="width:${w}%">`).join("")}<col style="width:${w}%"></colgroup>`:""}<thead><tr><th>الكود</th><th>البند</th>${ps.map(x=>`<th class="n cx-p">${wE(x.name)}${x.code?` <small>${wE(x.code)}</small>`:""}</th>`).join("")}<th class="n">إجمالي كل المشاريع</th></tr></thead><tbody>`+
    (rows.map(x=>line(grp(x)?"l"+Math.min(2,x.level):"","&nbsp;&nbsp;".repeat(print?0:x.level-1)+wE(wCF(x.code)),wE(x.name),ps.map(p=>val(p,x.code)))).join("")+(D.none.some(v=>v)?line("l1","—","بدون بند (مشتريات ومخزون)",D.none):"")||`<tr><td colspan="${ps.length+3}" class="wp-empty">لا توجد تكاليف على المشاريع</td></tr>`)+
    `</tbody>${print?"<tbody>":"<tfoot>"}<tr class="${print?"ptx-t ptx-all":""}"><td colspan="2">إجمالي المشروع${D.R.noLand?" (بدون سعر الأرض)":""}</td>${ps.map(x=>`<td class="${c}">${wN(x.tot)}</td>`).join("")}<td class="${c}">${wN(D.tot)}</td></tr>${print?"</tbody>":"</tfoot>"}</table>`;
}
function wCrossSet(k,v){if(k==="level")W.ui.crossLevel=v;else (W.ui.cross=W.ui.cross||{})[k]=v;wipRefresh()}
function wipRepCrossView(){
  const D=wCrossData(),{R,lvl,ps}=D;
  return `<div class="wp-head"><h2>🔀 تحليل البنود على المشاريع</h2><span class="sp"></span><button class="wp-btn ghost" onclick="wCrossPrint()">🖨 طباعة / PDF</button><button class="wp-btn ghost" onclick="wCrossXlsx()">⬇ Excel</button>
   <div class="sub">كل عمود مشروع باسمه، وكل صف بند، والرقم هو اللي اتصرف على البند ده في المشروع ده.</div></div>
  <div class="wp-filters no-print"><label class="wp-f"><span>المستوى</span><select class="wp-in" onchange="wCrossSet('level',+this.value)">${[[1,"المجموعات الرئيسية"],[2,"+ المجموعات الفرعية"],[4,"كل البنود"]].map(l=>`<option value="${l[0]}" ${lvl===l[0]?"selected":""}>${l[1]}</option>`).join("")}</select></label>
   <label class="wp-f" style="min-width:auto"><span>&nbsp;</span><span class="wp-land-ck"><input type="checkbox" ${R.noLand?"checked":""} onchange="wCrossSet('noLand',this.checked)"> بدون سعر الأرض</span></label></div>
  <div class="cx-cards">${ps.map(x=>`<div class="cx-card"><div class="cx-n">${wE(x.name)}</div><div class="cx-c">${wE(x.code)}</div><div class="cx-v">${wN(x.tot)}</div>${R.noLand?'<div class="cx-s">بدون سعر الأرض</div>':`<div class="cx-s"><span>الأرض <b>${wN(x.land)}</b></span><span>التطوير والمصروفات <b>${wN(x.tot-x.land)}</b></span></div>`}${x.acc?`<div class="cx-s"><span>منها مستحق لسه ما اتدفعش <b>${wN(x.acc)}</b></span></div>`:""}</div>`).join("")}</div>
  <div id="wpRepBox"><div class="wp-tw">${wCrossTable(D,false)}</div></div>`}
function wCrossTitle(){return "تحليل البنود على المشاريع"+((W.ui.cross||{}).noLand?" (بدون سعر الأرض)":"")}
function wCrossXlsx(){const t=document.getElementById("wpCross");if(!t)return;if(typeof glRptXlsx!=="function")return wToast("مكتبة Excel غير محمّلة","err");const c=t.cloneNode(true);c.querySelectorAll("th small").forEach(s=>{s.textContent=" ("+s.textContent+")"});glRptXlsx(wCrossTitle(),c.outerHTML,"البنود_على_المشاريع")}
function wCrossPrint(){
  const D=wCrossData();if(!D.ps.length)return wToast("مفيش تكاليف تتطبع","err");
  const css=igPtxCss()+'<style>.cx .l1 td{background:#cfe0f5!important;font-weight:800;font-size:15px}.cx .l2 td{background:#eef4fc!important;font-weight:700}.cx tbody tr:not(.l1):not(.l2):not(.ptx-t) td{background:#fff!important}.cx th{line-height:1.4}.cx th small{display:block;font-size:11.5px;font-weight:600;color:#f0c44c}</style>';
  let html=igProReportHtml({emoji:"🔀",title:wCrossTitle(),titleEn:"COST ITEMS BY PROJECT",sub:D.ps.length===1?"مشروع واحد":D.ps.length===2?"مشروعين":D.ps.length+(D.ps.length<=10?" مشاريع":" مشروع"),filters:D.R.noLand?["بدون سعر الأرض"]:[],kpis:[],tableHtml:css+wCrossTable(D,true)});
  try{const logo=window.coLogoCur&&window.coLogoCur()||"";if(logo)html=html.replace('<span class="emoji">🔀</span>','<img src="'+logo+'" alt="" style="height:38px;max-width:90px;object-fit:contain;background:#fff;border-radius:6px;padding:2px">')}catch(e){}
  openReportPreview(html,wCrossTitle(),"تحليل_البنود_على_المشاريع");
}

/* ---------- حماية الحركات المقابلة في الخزن والبنوك ---------- */
(function(){try{if(typeof txDel==="function"&&!window.__wipTxDelWrapped){window.__wipTxDelWrapped=true;const _o=txDel;txDel=async function(id,direction){try{const e=(state.treasuryEntries||[]).find(x=>String(x.id)===String(id));if(e&&e.sourceModule==="wip"){wToast("الحركة دي جاية من «صرف على المشروع» ("+(e.wipTxnNo||"")+") — الغيها من حركات المشاريع عشان تتلغي في الاتنين","err");return}}catch(_){}return _o.apply(this,arguments)}}}catch(e){}
 try{if(typeof txUnpost==="function"&&!window.__wipTxUnWrapped){window.__wipTxUnWrapped=true;const _u=txUnpost;txUnpost=async function(id,direction){try{const e=(state.treasuryEntries||[]).find(x=>String(x.id)===String(id));if(e&&e.sourceModule==="wip"){wToast("الحركة دي جاية من «صرف على المشروع» — الغيها من حركات المشاريع","err");return}}catch(_){}return _u.apply(this,arguments)}}}catch(e){}})();
/* ===== تغيير بند الحركة (إعادة التوجيه) ===== */
function wipTxnReroute(id){if(!wNeedCo())return;const t=W.txns.find(x=>String(x.id)===String(id));if(!t||!wLive(t))return;
  if(!wCan("edit"))return wToast("لا تملك صلاحية تعديل الحركات","err");
  const p=wProj(t.project_id),it=wItem(t.cost_item_id);W.ui.rr={id:t.id,item:t.cost_item_id||"",desc:t.description||""};
  wModal("✎ تغيير بند الحركة "+wE(t.txn_no||""),`<div class="wp-form wt-form">
   <label class="wp-f"><span>المشروع</span><input class="wp-in" value="${wE(p?(p.code||p.no||"")+" — "+(p.name||""):"")}" disabled></label>
   <label class="wp-f"><span>المبلغ</span><input class="wp-in" dir="ltr" style="text-align:right" value="${wN(t.amount)}" disabled></label>
   <label class="wp-f full"><span>البند الحالي</span><input class="wp-in" value="${wE(it?wCF(it.code)+" — "+it.name:"—")}" disabled></label>
   <label class="wp-f full"><span>البند الجديد * <small style="color:#64748b">— اكتب جزء من الاسم أو الكود واختار من الشجرة</small></span><input class="wp-in" id="wrrItem" list="wtTreeDL" autocomplete="off" value="${wE(wTreeVal(t.cost_item_id))}" oninput="wRrPick(this)" onchange="wRrPick(this)"></label>
   <label class="wp-f full"><span>البيان</span><input class="wp-in" value="${wE(t.description||"")}" oninput="W.ui.rr.desc=this.value"></label>
   ${t.source==="gl"?`<div class="wp-f full" style="font-size:12px;color:#64748b">الحركة دي مربوطة بقيد سابق، وتغيير البند بيغيّر توجيهها في المشروع بس، والقيد نفسه ما بيتغيرش.</div>`:""}
  </div>${wTreeDL()}`,`<button class="wp-btn pri" onclick="wipTxnRerouteSave()">✓ حفظ</button><button class="wp-btn ghost" onclick="wCloseModal()">إلغاء</button>`);
  setTimeout(()=>{const n=document.getElementById("wrrItem");if(n){n.focus();n.select()}},60)}
function wRrPick(inp){const code=String(inp.value||"").split("|")[0].replace(/[-\s]/g,"");const it=W.items.find(x=>x.code===code&&!x.is_group);W.ui.rr.item=it?it.id:"";inp.classList.toggle("ok",!!it)}
async function wipTxnRerouteSave(){const R=W.ui.rr;if(!R)return;const t=W.txns.find(x=>String(x.id)===String(R.id));if(!t)return;
  const it=R.item?wItem(R.item):null;if(!it||it.is_group)return wToast("اختار بند من الشجرة (بند مالوش فروع)","err");
  const desc=String(R.desc||"").trim();if(String(it.id)===String(t.cost_item_id)&&desc===(t.description||""))return wCloseModal();
  try{const r=await sb.from("con_project_txns").update({cost_item_id:it.id,description:desc,updated_at:new Date().toISOString()}).eq("id",t.id).select("*").single();if(r.error)throw r.error;
    Object.assign(t,r.data);wCloseModal();wipRefresh();wToast("✓ الحركة "+(t.txn_no||"")+" بقت على البند "+wCFi(it.code)+" "+it.name,"ok")}
  catch(e){wToast("تعذّر الحفظ: "+wErr(e),"err")}}
/* ---------- شجرة بنود المقاولات (مشتركة بين المقاولات والمشاريع تحت التنفيذ) ---------- */
function wCF(c){c=String(c==null?"":c);if(!/^\d+$/.test(c)||c.length<3)return c;return [c.slice(0,2),c.slice(2,5),c.slice(5,8),c.slice(8)].filter(Boolean).join("-")}
function wCFi(c){return "\u2066"+wCF(c)+"\u2069"}
var WT_LVN=["","مجموعة رئيسية","مجموعة فرعية","بند","بند تفصيلي"];
function wKids(code){return W.items.filter(x=>(x.parent_code||"")===(code||""))}
function wItemUseAll(id){return W.txns.filter(t=>String(t.cost_item_id)===String(id)).length}
function wItemConUse(id){let n=0;try{(state.conContracts||[]).forEach(c=>(c.items||[]).forEach(i=>{if(String(i.costItemId||"")===String(id))n++}));(state.conTenders||[]).forEach(c=>(c.items||[]).forEach(i=>{if(String(i.costItemId||"")===String(id))n++}))}catch(e){}return n}
function wNextChildCode(parent){const p=parent?wItemByCode(parent):null;const lvl=p?Number(p.level)+1:1;const w=lvl===1?2:lvl===4?4:3;const pre=parent||"";
  let mx=0;wKids(parent).forEach(x=>{const t=String(x.code).slice(pre.length);if(/^\d+$/.test(t)){const n=parseInt(t,10);if(n>mx)mx=n}});return pre+String(mx+1).padStart(w,"0")}
function wtOpenTo(n){W.ui.itemsOpen={};W.items.forEach(x=>{if(x.is_group&&Number(x.level)<n)W.ui.itemsOpen[x.code]=true});W.ui.itemDepth=n;wipRefresh()}
function wtToggle(code,ev){if(ev)ev.stopPropagation();W.ui.itemsOpen[code]=!W.ui.itemsOpen[code];W.ui.itemDepth=0;wipRefresh()}
function wtSel(id){W.ui.itemSel=id;document.querySelectorAll("#wtTable tr.sel").forEach(r=>r.classList.remove("sel"));const r=document.querySelector('#wtTable tr[data-id="'+id+'"]');if(r)r.classList.add("sel");const b=document.getElementById("wtBar");if(b)b.innerHTML=wtBarHtml()}
function wtSearch(v){W.ui.itemQ=v;clearTimeout(W._wtq);W._wtq=setTimeout(()=>{const c=document.getElementById("wtBody");if(c){c.innerHTML=wtRowsHtml();const n=document.getElementById("wtHits");if(n)n.textContent=W._wtHits||""}},180)}
function wtVisible(){const open=W.ui.itemsOpen,q=String(W.ui.itemQ||"").trim();
  if(q){const ql=q.toLowerCase(),qd=q.replace(/[-\s]/g,"");const hit=new Set();let n=0;
    W.items.forEach(x=>{const m=String(x.name||"").toLowerCase().indexOf(ql)>=0||(/^\d+$/.test(qd)&&String(x.code).indexOf(qd)===0);if(!m)return;n++;hit.add(x.code);let pc=x.parent_code;while(pc){hit.add(pc);const pp=wItemByCode(pc);pc=pp&&pp.parent_code}});
    W._wtHits=n?n+" نتيجة":"مفيش نتايج";return W.items.filter(x=>hit.has(x.code))}
  W._wtHits="";return W.items.filter(x=>{let pc=x.parent_code;while(pc){if(!open[pc])return false;const pp=wItemByCode(pc);pc=pp&&pp.parent_code}return true})}
function wtRowsHtml(){const open=W.ui.itemsOpen,q=String(W.ui.itemQ||"").trim(),sel=W.ui.itemSel;const usage={},kids={};
  W.txns.filter(wLive).forEach(t=>{usage[t.cost_item_id]=(usage[t.cost_item_id]||0)+1});W.items.forEach(x=>{if(x.parent_code)kids[x.parent_code]=(kids[x.parent_code]||0)+1});
  const vis=wtVisible();if(!vis.length)return `<tr><td colspan="9" class="wp-empty">${q?"مفيش بند بالاسم أو الكود ده":"مفيش بنود لسه — ابدأ بـ «＋ مجموعة رئيسية»"}</td></tr>`;
  const ce=wCan("edit"),ca=wCan("add"),cd=wCan("delete");
  return vis.map(x=>{const l=Math.min(4,Number(x.level)||1),cc=wCC(x.cost_center_id),k=kids[x.code]||0,isOpen=q||open[x.code];
    const tg=k?`<button class="wt-tg" type="button" onclick="wtToggle('${x.code}',event)" title="${isOpen?"قفل":"فتح"}">${isOpen?"－":"＋"}</button>`:'<span class="wt-tg0"></span>';
    return `<tr class="wt-l${l}${k||x.is_group?"":" leaf"}${x.is_active===false?" off":""}${String(sel)===String(x.id)?" sel":""}" data-id="${x.id}" onclick="wtSel('${x.id}')" ondblclick="${ce?`wipItemForm('${x.id}')`:""}">
    <td class="wt-name"><div class="wt-nm" style="--d:${l-1}">${tg}<span class="wt-ic">${k||x.is_group?"📁":"📄"}</span><span class="wt-tx">${wE(x.name)}</span>${k?`<span class="wt-k">${k}</span>`:""}</div></td>
    <td class="wt-code">${wE(wCF(x.code))}</td>
    <td class="wt-hm wt-nw"><span class="wt-lv wt-lv${l}">${l} · ${WT_LVN[l]}</span></td>
    <td class="wt-hm wt-nw">${wE(WIP_CT[x.cost_type]||"")}</td>
    <td class="wt-hm">${wE(cc?cc.center_code+" "+cc.center_name:"")}</td>
    <td class="wt-co wt-hm">${wE(x.company_id||wCo())}</td>
    <td class="n wt-hm">${usage[x.id]||""}</td>
    <td class="wt-hm">${x.is_active===false?'<span class="wt-st off">موقوف</span>':'<span class="wt-st">فعّال</span>'}</td>
    <td class="wt-act" onclick="event.stopPropagation()">${ca&&l<4?`<button class="wt-i" type="button" title="إضافة فرعي" onclick="wipItemForm(null,'${x.code}')">＋</button>`:""}${ce?`<button class="wt-i" type="button" title="تعديل" onclick="wipItemForm('${x.id}')">✎</button>`:""}${cd?`<button class="wt-i dng" type="button" title="حذف" onclick="wipItemDelete('${x.id}')">🗑</button>`:""}</td></tr>`}).join("")}
function wtBarHtml(){const s=W.ui.itemSel?wItem(W.ui.itemSel):null;const ca=wCan("add"),ce=wCan("edit"),cd=wCan("delete");const lv=s?Number(s.level):0;
  const b=(ico,lab,fn,dis,dng)=>`<button class="wt-b${dng?" dng":""}" type="button" ${dis?"disabled":""} onclick="${fn}">${ico} <span>${lab}</span></button>`;
  return b("＋","مجموعة رئيسية","wipItemForm(null,'')",!ca)+b("＋","إضافة فرعي",s?`wipItemForm(null,'${s.code}')`:"",!ca||!s||lv>=4)+b("✎","تعديل",s?`wipItemForm('${s.id}')`:"",!ce||!s)+b("🗑","حذف",s?`wipItemDelete('${s.id}')`:"",!cd||!s,true)
   +`<span class="wt-selx">${s?`المحدد: <b>${wE(wCF(s.code))}</b> ${wE(s.name)}`:"اختار بند من الجدول علشان تعدّل أو تحذف أو تضيف تحته"}</span>`}
function wipItemsView(){const U=W.ui;const cnt=[0,0,0,0,0];W.items.forEach(x=>{cnt[Math.min(4,Number(x.level)||1)]++});const co=wCo();const leaves=wLeafItems().length;
  return `<div class="wp-head"><h2>🌳 شجرة بنود المقاولات</h2><span class="sp"></span>${co?`<span class="wt-cochip">🏢 كود الشركة <b>${wE(co)}</b> — ${wE(wCoName(co))}</span>`:""}
   <div class="sub">نفس الشجرة دي هي اللي بتظهر في عقود المقاولات والمناقصات والصرف على المشاريع، نسخة واحدة لكل شركة. البند اللي مالوش فروع هو اللي بيتصرف عليه.</div></div>
  <div class="wt-chips">${[1,2,3,4].filter(l=>cnt[l]).map(l=>`<span class="wt-chip wt-lv${l}">${WT_LVN[l]}: <b>${cnt[l]}</b></span>`).join("")}${leaves!==cnt[3]+cnt[4]?`<span class="wt-chip">بنود بيتصرف عليها: <b>${leaves}</b></span>`:""}</div>
  <div class="wt-tools no-print" data-igmx-off="1"><div class="wt-bar" id="wtBar">${wtBarHtml()}</div>
   <div class="wt-bar wt-bar2"><span class="wt-qw"><span class="wt-qi">⌕</span><input class="wp-in wt-q" placeholder="بحث بالاسم أو الكود" value="${wE(U.itemQ||"")}" oninput="wtSearch(this.value)"></span><span class="wt-hits" id="wtHits">${U.itemQ?(wtVisible(),W._wtHits):""}</span>
    <button class="wt-b" type="button" onclick="wtOpenTo(9)">⌄ <span>فتح الكل</span></button><button class="wt-b" type="button" onclick="W.ui.itemsOpen={};W.ui.itemDepth=1;wipRefresh()">⌃ <span>إغلاق الكل</span></button>
    <select class="wp-in wt-dep" onchange="wtOpenTo(+this.value)"><option value="0" ${!U.itemDepth?"selected":""}>إظهار حتى…</option>${[1,2,3,4].map(l=>`<option value="${l}" ${U.itemDepth===l?"selected":""}>المستوى ${l}</option>`).join("")}</select>
    <button class="wt-b" type="button" onclick="wtXlsx()">📊 <span>Excel</span></button><button class="wt-b" type="button" onclick="wtPrint()">🖨 <span>طباعة</span></button></div></div>
  <div class="wp-tw wt-tw" data-igmx-off="1"><table class="wp-t wt-t" id="wtTable"><thead><tr><th>البند</th><th>الكود</th><th class="wt-hm">المستوى</th><th class="wt-hm">النوع</th><th class="wt-hm">مركز التكلفة</th><th class="wt-hm">كود الشركة</th><th class="n wt-hm">حركات</th><th class="wt-hm">الحالة</th><th></th></tr></thead><tbody id="wtBody">${wtRowsHtml()}</tbody></table></div>`}
function wtAllRows(){return W.items.map(x=>{const cc=wCC(x.cost_center_id);return [wCF(x.code),x.name,Number(x.level)||1,WT_LVN[Math.min(4,Number(x.level)||1)],WIP_CT[x.cost_type]||"",cc?cc.center_code+" "+cc.center_name:"",x.company_id||wCo(),x.is_active===false?"موقوف":"فعّال"]})}
var WT_HDR=["الكود","البند","المستوى","نوع المستوى","النوع","مركز التكلفة","كود الشركة","الحالة"];
function wtXlsx(){try{if(!window.XLSX)return wToast("مكتبة Excel مش محمّلة","err");const ws=XLSX.utils.aoa_to_sheet([WT_HDR].concat(wtAllRows()));ws["!cols"]=[{wch:16},{wch:48},{wch:8},{wch:14},{wch:10},{wch:26},{wch:10},{wch:8}];ws["!views"]=[{RTL:true}];
  const wb=XLSX.utils.book_new();wb.Workbook={Views:[{RTL:true}]};XLSX.utils.book_append_sheet(wb,ws,"شجرة البنود");XLSX.writeFile(wb,"شجرة_بنود_المقاولات_"+(wCo()||"all")+".xlsx")}catch(e){wToast("تعذّر التصدير: "+wErr(e),"err")}}
function wtPrint(){const rows=wtAllRows();const w=window.open("","_blank");if(!w)return wToast("المتصفح منع فتح نافذة الطباعة","err");
  const bg=["","#eaf1f8","#f3f5f8","#fff","#fdfbf5"];
  w.document.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>شجرة بنود المقاولات</title><style>body{font-family:Cairo,CairoEmb,Tahoma,sans-serif;margin:18px;color:#1f2937}h2{margin:0 0 4px}table{width:100%;border-collapse:collapse;font-size:11.5px}th{background:#f1f5f9;border-bottom:2px solid #cbd5e1;padding:6px;text-align:right}td{padding:5px 6px;border-bottom:1px solid #e5e7eb}@page{size:A4;margin:12mm}</style></head><body><h2>🌳 شجرة بنود المقاولات</h2><div style="color:#64748b;margin-bottom:10px">${wE(wCo()?("كود الشركة "+wCo()+" — "+wCoName(wCo())):"كل الشركات")} — ${rows.length} بند</div><table><thead><tr>${WT_HDR.map(h=>`<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr style="background:${bg[r[2]]};${r[2]<3?"font-weight:700":""}"><td style="white-space:nowrap;direction:ltr;text-align:right">${wE(r[0])}</td><td style="padding-right:${(r[2]-1)*16+6}px">${wE(r[1])}</td>${r.slice(2).map(c=>`<td>${wE(c)}</td>`).join("")}</tr>`).join("")}</tbody></table><script>setTimeout(function(){window.print()},300)<\/script></body></html>`);w.document.close()}
function wipItemForm(id,parent){if(!wNeedCo())return;
  const x=id?wItem(id):null;const p=x?(x.parent_code?wItemByCode(x.parent_code):null):(parent?wItemByCode(parent):null);const lvl=x?Number(x.level):p?Number(p.level)+1:1;
  if(!x&&lvl>4)return wToast("أقصى عمق للشجرة 4 مستويات","err");
  if(!x&&p&&!p.is_group){const u=wItemUseAll(p.id)+wItemConUse(p.id);if(u)return wToast(`البند ${wCFi(p.code)} عليه ${u} حركة، فمينفعش يتعمل تحته بنود فرعية. اعمل بند جديد جنبه بدل كده.`,"err")}
  const F=W.ui.itemEdit=x?Object.assign({},x):{code:wNextChildCode(parent||""),name:"",parent_code:parent||null,level:lvl,is_group:lvl<3,unit:"",cost_type:lvl>=3?(p&&p.cost_type||"works"):"",cost_center_id:"",is_active:true,notes:""};
  const kids=x?wKids(x.code).length:0;const co=x?(x.company_id||wCo()):wCo();
  const hint=lvl===1?"رقمين، مثال 37":lvl===4?`كود الأب + 4 أرقام، مثال ${wCFi(p.code+"0001")}`:`كود الأب + 3 أرقام، مثال ${p?wCFi(p.code+"001"):""}`;
  wModal(x?"✎ تعديل بند":"＋ بند جديد"+(p?" تحت «"+wE(p.name)+"»":""),`<div class="wp-form wt-form">
   <label class="wp-f"><span>كود الشركة</span><input class="wp-in" value="${wE(co+" — "+wCoName(co))}" disabled></label>
   <label class="wp-f"><span>المستوى</span><input class="wp-in" value="${lvl} — ${WT_LVN[lvl]||""}${x&&kids?" ("+kids+" فرعي)":""}" disabled></label>
   ${p?`<label class="wp-f full"><span>تحت البند</span><input class="wp-in" value="${wE(wCF(p.code)+" — "+p.name)}" disabled></label>`:""}
   <label class="wp-f full"><span>الكود ${x?"":"<small style='color:#64748b'>— "+hint+"</small>"}</span><input class="wp-in" id="wtCode" dir="ltr" style="text-align:right" value="${wE(wCF(F.code))}" ${x?"disabled":""} oninput="W.ui.itemEdit.code=this.value.replace(/[-\\s]/g,'')"></label>
   <label class="wp-f full"><span>اسم البند *</span><input class="wp-in" id="wtName" value="${wE(F.name)}" oninput="W.ui.itemEdit.name=this.value"></label>
   <label class="wp-f"><span>نوع التكلفة</span><select class="wp-in" onchange="W.ui.itemEdit.cost_type=this.value"><option value=""></option>${Object.keys(WIP_CT).map(k=>`<option value="${k}" ${F.cost_type===k?"selected":""}>${WIP_CT[k]}</option>`).join("")}</select></label>
   <label class="wp-f"><span>مركز التكلفة (اختياري)</span><select class="wp-in" onchange="W.ui.itemEdit.cost_center_id=this.value"><option value="">—</option>${W.ccs.filter(c=>c.is_active!==false&&!c.is_group).map(c=>`<option value="${c.id}" ${String(F.cost_center_id)===String(c.id)?"selected":""}>${wE(c.center_code+" — "+c.center_name)}</option>`).join("")}</select></label>
   <label class="wp-f"><span>الوحدة</span><input class="wp-in" value="${wE(F.unit||"")}" oninput="W.ui.itemEdit.unit=this.value" placeholder="م³، طن، مقطوعية"></label>
   <label class="wp-f"><span>الحالة</span><select class="wp-in" onchange="W.ui.itemEdit.is_active=this.value==='1'"><option value="1" ${F.is_active!==false?"selected":""}>فعّال</option><option value="0" ${F.is_active===false?"selected":""}>موقوف</option></select></label>
   <label class="wp-f full"><span>ملاحظات</span><input class="wp-in" value="${wE(F.notes||"")}" oninput="W.ui.itemEdit.notes=this.value"></label></div>`,
   `<button class="wp-btn pri" onclick="wipItemSave()">✓ حفظ</button><button class="wp-btn ghost" onclick="wCloseModal()">إلغاء</button>`);
  setTimeout(()=>{const n=document.getElementById("wtName");if(n)n.focus()},60)}
async function wipItemSave(){const F=W.ui.itemEdit;if(!F)return;if(!wNeedCo())return;F.name=String(F.name||"").trim();F.code=String(F.code||"").replace(/[-\s]/g,"");
  if(!F.code||!F.name)return wToast("اكتب الكود واسم البند","err");
  const p=F.parent_code?wItemByCode(F.parent_code):null;
  if(!F.id){const lvl=Number(F.level);const need=lvl===1?2:lvl===4?4:3;const pre=F.parent_code||"";
    if(!/^\d+$/.test(F.code))return wToast("الكود أرقام بس","err");
    if(F.code.indexOf(pre)!==0||F.code.length!==pre.length+need)return wToast(pre?`الكود لازم يبدأ بكود الأب ${wCFi(pre)} وبعده ${need} أرقام`:"كود المجموعة الرئيسية رقمين بالظبط (مثال 37)","err");
    if(W.items.some(x=>x.code===F.code&&String(x.company_id||wCo())===wCo()))return wToast("الكود ده موجود قبل كده","err")}
  const row={code:F.code,name:F.name,parent_code:F.parent_code||null,level:Number(F.level),is_group:F.id?!!F.is_group:Number(F.level)<3,unit:F.unit||null,cost_type:F.cost_type||null,cost_center_id:F.cost_center_id||null,is_active:F.is_active!==false,notes:F.notes||null,updated_at:new Date().toISOString()};
  try{if(!F.id&&p&&!p.is_group){const u=await sb.from("con_cost_items").update({is_group:true,updated_at:new Date().toISOString()}).eq("id",p.id).select().single();if(u.error)throw u.error;Object.assign(p,u.data)}
    const r=F.id?await sb.from("con_cost_items").update(row).eq("id",F.id).select().single():await sb.from("con_cost_items").insert(Object.assign({company_id:wCo()},row)).select().single();if(r.error)throw r.error;
    if(F.id)Object.assign(wItem(F.id),r.data);else{W.items.push(r.data);W.items.sort((a,b)=>String(a.code).localeCompare(String(b.code)));let pc=F.parent_code;while(pc){W.ui.itemsOpen[pc]=true;const pp=wItemByCode(pc);pc=pp&&pp.parent_code}W.ui.itemSel=r.data.id}
    wCloseModal();wToast("✓ اتحفظ البند","ok");wipRefresh()}catch(e){wToast("تعذّر الحفظ: "+wErr(e),"err")}}
async function wipItemDelete(id){if(!wNeedCo())return;const x=wItem(id);if(!x)return;
  const k=wKids(x.code).length;if(k)return wToast(`مينفعش تحذف «${x.name}» — تحته ${k} بند فرعي. احذف الفروع الأول أو اوقفه من التعديل.`,"err");
  const u=wItemUseAll(x.id);if(u)return wToast(`مينفعش تحذف «${x.name}» — عليه ${u} حركة صرف. تقدر توقفه من التعديل بدل الحذف.`,"err");
  const cu=wItemConUse(x.id);if(cu)return wToast(`مينفعش تحذف «${x.name}» — مستخدم في ${cu} بند في العقود أو المناقصات.`,"err");
  if(!(await wConfirm(`هتحذف البند ${wCFi(x.code)} — ${x.name}. الحذف نهائي، متأكد؟`,{title:"حذف بند",ok:"🗑 حذف",danger:true})))return;
  try{const r=await sb.from("con_cost_items").delete().eq("id",x.id);if(r.error)throw r.error;W.items=W.items.filter(y=>y.id!==x.id);if(W.ui.itemSel===x.id)W.ui.itemSel="";
    const p=x.parent_code?wItemByCode(x.parent_code):null;if(p&&Number(p.level)>=3&&!wKids(p.code).length){const r2=await sb.from("con_cost_items").update({is_group:false,updated_at:new Date().toISOString()}).eq("id",p.id).select().single();if(!r2.error)Object.assign(p,r2.data)}
    wToast("✓ اتحذف البند","ok");wipRefresh()}catch(e){const m=wErr(e);wToast(/foreign|23503/i.test(m+(e&&e.code||""))?"مينفعش يتحذف — البند مربوط بقيود أو حركات":"تعذّر الحذف: "+m,"err")}}
/* اختيار البند من الشجرة في العقود والمناقصات */
function wTreeDLOpts(){return wLeafItems().map(x=>`<option value="${wE(wCF(x.code)+" | "+x.name)}"></option>`).join("")}
function wTreeDL(){if(!W.loaded||W.co!==wCo()){Promise.resolve(wipLoad()).then(()=>{const d=document.getElementById("wtTreeDL");if(d)d.innerHTML=wTreeDLOpts()}).catch(()=>{})}return `<datalist id="wtTreeDL">${W.loaded?wTreeDLOpts():""}</datalist>`}
function wTreeVal(id){const it=id?wItem(id):null;return it?wCF(it.code)+" | "+it.name:""}
function wTreePick(inp,kind){const v=String(inp.value||"").trim();const tr=inp.closest("tr");if(!tr)return;
  if(!v){tr.dataset.costItem="";inp.classList.remove("ok");return}
  const code=v.split("|")[0].replace(/[-\s]/g,"");const it=W.items.find(x=>x.code===code&&!x.is_group);if(!it){inp.classList.remove("ok");tr.dataset.costItem="";return}
  const l1=wItemByCode(code.slice(0,2))||it;const set=(c,val)=>{const e=tr.querySelector(c);if(e&&val!=null)e.value=val};tr.dataset.costItem=it.id;inp.classList.add("ok");
  if(kind==="ci"){set(".ciMain",l1.name);set(".ciMainCode",wCF(l1.code));set(".ciSub",it.name);set(".ciSubCode",wCF(it.code));if(it.unit){const u=tr.querySelector(".ciUnit");if(u&&[...u.options].some(o=>o.value===it.unit))u.value=it.unit}}
  else{set(".tn-main",l1.name);set(".tn-sub",it.name);if(it.unit)set(".tn-unit",it.unit)}}

