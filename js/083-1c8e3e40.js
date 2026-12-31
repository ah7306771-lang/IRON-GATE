
/* ==========================================================
   🤖 منادة البوت — واجهة محادثة لسؤال البرنامج بلغة طبيعية
========================================================== */
// (v21) esc العام: دوال التيليجرام ومنادة البوت كانت تستدعي esc() بلا أي تعريف في نطاقها — فأقسام التيليجرام كانت تطلع فاضية والبوت مبيردش. التعريف مرة واحدة على window وبحارس حتى لا يتكرر.
if(typeof window.esc!=='function')window.esc=(typeof escapeHtml==='function')?escapeHtml:function(v){return String(v==null?'':v);};
window.botCallerHistory = window.botCallerHistory || [];
/* ============ نظام المقاولات: عقود + بنود + مستخلصات (نموذج المستخدم) ============ */
if(!state.conContracts) state.conContracts=[];
if(!state.conCerts) state.conCerts=[];
function conPctTxt(x){ return String(Math.round(x*10000)/100); }
const CON_UNITS=["م2","م3","مقطوعية","عدد","يومية"];
function conContract(id){ return (state.conContracts||[]).find(c=>c.id===id); }
function conPartyName(c){ if(!c)return "—"; const a=(c.partyKind==="customer"?state.customers:state.suppliers)||[]; const p=a.find(x=>String(x.id)===String(c.partyId)); return p?p.name:(c.partyName||"—"); }
function conContractTotal(c){ return (c.items||[]).reduce((s,it)=>s+(+(it.qty||0))*(+(it.price||0)),0); }
function conPrevQty(contractId,subCode,beforeId){ return (state.conCerts||[]).filter(x=>x.contractId===contractId&&x.id!==beforeId&&x.status==="approved").reduce((s,x)=>s+(x.lines||[]).filter(l=>l.subCode===subCode).reduce((t,l)=>t+(+l.curQty||0),0),0); }
function conCertExpectedPrevQty(contractCerts,currentIndex,subCode){ return (contractCerts||[]).slice(0,Math.max(0,currentIndex)).filter(x=>x&&x.status==="approved").reduce((sum,x)=>sum+(x.lines||[]).filter(l=>String(l.subCode)===String(subCode)).reduce((a,l)=>a+Number(l.curQty||0),0),0); }
function conContractFinancialBalances(contract,excludeCertId){
  const approved=(state.conCerts||[]).filter(x=>String(x.contractId)===String(contract?.id)&&x.status==="approved"&&String(x.id)!==String(excludeCertId));
  const advanceUsed=approved.reduce((sum,x)=>sum+(Number(x.advance)||0),0);
  const retentionTotal=approved.reduce((sum,x)=>sum+conCertCalc(x,contract).ret,0);
  const retentionReleased=approved.reduce((sum,x)=>sum+(Number(x.retRelease)||0),0);
  const terms=contract?.terms||{};
  const advanceLimit=Number(terms.advanceAmount)>0?Number(terms.advanceAmount):conContractTotal(contract)*(Number(terms.advancePct)||0)/100;
  return {advanceLimit,advanceUsed,advanceRemaining:Math.max(0,advanceLimit-advanceUsed),retentionHeld:Math.max(0,retentionTotal-retentionReleased),retentionTotal,retentionReleased};
}
function conCertCalc(cert,contract){
  const lines=(cert.lines||[]).map(l=>{ const it=(contract.items||[]).find(i=>i.subCode===l.subCode)||{};
    const assigned=+(it.qty||0), price=+(it.price||0), prevQty=+(l.prevQty||0), curQty=+(l.curQty||0);
    return {...l,assigned,price,prevPct:assigned?prevQty/assigned:0,curPct:assigned?curQty/assigned:0,totPct:assigned?(prevQty+curQty)/assigned:0,totQty:prevQty+curQty,curVal:curQty*price,totVal:(prevQty+curQty)*price}; });
  const curWorks=lines.reduce((s,l)=>s+l.curVal,0), totWorks=lines.reduce((s,l)=>s+l.totVal,0), prevWorks=totWorks-curWorks;
  const r=contract.rates||{}; const vat=curWorks*(+(r.vat??0.14)), wh=curWorks*(+(r.wh??0.01)), ret=curWorks*(+(r.ret??0.05));
  const adv=+(cert.advance||0), soc=+(cert.social||0), ded=+(cert.deduct||0), add=+(cert.additions||0), retRelease=+(cert.retRelease||0);
  const net=curWorks+vat-wh-adv-ret-soc-ded+add+retRelease;
  return {lines,curWorks,totWorks,prevWorks,vat,wh,ret,adv,soc,ded,add,retRelease,net};
}
function viewConContracts(){
  return `<h2>عقود المقاولات وبنود الأعمال</h2>
  ${conLocalNote()}
  <div class="toolbar no-print"><button class="btn primary" onclick="conContractForm()">+ عقد جديد</button></div>
  <div class="card"><table><thead><tr><th>رقم العقد</th><th>المشروع</th><th>المقاول / العميل</th><th>النوع</th><th>نوع العمل</th><th>تاريخ التعاقد</th><th>البنود</th><th>إجمالي العقد</th><th>الحالة</th><th>المنفذ فعليًا</th><th>نسبة التنفيذ</th><th></th></tr></thead><tbody>
  ${(state.conContracts||[]).map(c=>{const ex=conExecutionSummary(c);return `<tr><td>${escapeHtml(c.no||"")}</td><td>${escapeHtml(c.project)}</td><td>${escapeHtml(conPartyName(c))}</td><td>${c.partyKind==="customer"?"مقاول رئيسي (عميل)":"مقاول باطن (مورد)"}</td><td>${escapeHtml(c.workType||"")}</td><td>${c.date||""}</td><td>${(c.items||[]).length}</td><td class="num">${fmt(conContractTotal(c))}</td><td>${({draft:"مسودة",active:"ساري",suspended:"موقوف",completed:"مكتمل",cancelled:"ملغي"}[c.status||"draft"])}</td><td class="num">${fmt(ex.value)}</td><td>${ex.pct.toFixed(1)}%</td>
  <td class="no-print"><button class="btn sm" onclick="conContractForm('${c.id}')">تعديل</button> <button class="btn ghost sm" title="مستخلصات العقد" onclick="go('conCerts');conCertFilter('${c.id}')">مستخلصات</button> <button class="btn ghost sm" title="التنفيذ الفعلي" onclick="conExecutionForm('${c.id}')">تنفيذ</button></td></tr>`}).join("")||'<tr><td colspan="12">لا توجد عقود بعد</td></tr>'}
  </tbody></table></div>`;
}
function bindConContracts(){}
function conContractForm(id){
  const old=id?conContract(id):null;
  const c=old||{id:"con"+Date.now()+"_"+Math.random().toString(36).slice(2,6),no:"CT-"+((state.conContracts||[]).length+1),partyKind:"supplier",date:today(),rates:{vat:0.14,wh:0.01,ret:0.05},items:[],status:"draft",terms:{paymentDays:0,advancePct:0,advanceAmount:0,notes:""}};
  window._conDraft=c;
  const parties=(c.partyKind==="customer"?state.customers:state.suppliers)||[];
  const itemRows=(c.items||[]).map((it,i)=>conItemRow(it,i)).join("");
  const terms=c.terms||{};
  openModal(`${id?"تعديل عقد":"عقد مقاولات جديد"}`,`
  <style>#modalBackdrop .modal{max-width:96vw;width:1200px}#ccItems input{min-width:78px}</style>
  <div class="chip" style="display:block;margin-bottom:10px">نوع العقد يتحدد حسب الطرف: عقد عميل أو عقد مقاول باطن. كل عقد يرتبط بمشروع مستقل، ويمكن إنشاء أكثر من عقد للمشروع الواحد.</div>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:10px">
    <label class="fld"><span>رقم العقد *</span><input class="inp" id="ccNo" value="${escapeHtml(c.no||"")}"></label>
    <label class="fld"><span>المشروع *</span><select class="inp" id="ccProjectLink" onchange="conContractProjectLink()"><option value="">— اختر المشروع —</option>${(state.conProjects||[]).map(p=>`<option value="${escapeAttr(p.id)}" ${String(c.projectId||"")===String(p.id)?"selected":""}>${escapeHtml((p.no||"")+" — "+(p.name||""))}</option>`).join("")}</select><input type="hidden" id="ccProject" value="${escapeHtml(c.project||"")}"></label>
    <label class="fld"><span>نوع العقد *</span><select class="inp" id="ccKind" onchange="conKindSwap('${c.id}')"><option value="supplier" ${c.partyKind==="supplier"?"selected":""}>مقاول باطن</option><option value="customer" ${c.partyKind==="customer"?"selected":""}>عقد عميل</option></select></label>
    <label class="fld"><span>المقاول / العميل *</span><select class="inp" id="ccParty"><option value="">— اختر الطرف —</option>${parties.map(p=>`<option value="${escapeAttr(p.id)}" ${String(p.id)===String(c.partyId)?"selected":""}>${escapeHtml(p.name)}</option>`).join("")}</select></label>
    <label class="fld"><span>نوع العمل</span><input class="inp" id="ccWork" value="${escapeHtml(c.workType||"")}"></label>
    <label class="fld"><span>التصنيف</span><input class="inp" id="ccClass" value="${escapeHtml(c.classification||"")}"></label>
    <label class="fld"><span>تاريخ التعاقد *</span><input class="inp" id="ccDate" type="date" value="${c.date||today()}"></label>
    <label class="fld"><span>بداية العقد</span><input class="inp" id="ccStart" type="date" value="${c.startDate||c.date||today()}"></label>
    <label class="fld"><span>نهاية العقد</span><input class="inp" id="ccEnd" type="date" value="${c.endDate||""}"></label>
    <label class="fld"><span>حالة العقد</span><select class="inp" id="ccStatus">${[["draft","مسودة"],["active","ساري"],["suspended","موقوف"],["completed","مكتمل"],["cancelled","ملغي"]].map(([v,n])=>`<option value="${v}" ${(c.status||"draft")===v?"selected":""}>${n}</option>`).join("")}</select></label>
    <label class="fld"><span>ضريبة القيمة المضافة %</span><input class="inp" id="ccVat" type="number" step="0.01" min="0" max="100" value="${conPctTxt(c.rates?.vat??0.14)}"></label>
    <label class="fld"><span>ضريبة الخصم %</span><input class="inp" id="ccWh" type="number" step="0.01" min="0" max="100" value="${conPctTxt(c.rates?.wh??0.01)}"></label>
    <label class="fld"><span>تأمين أعمال %</span><input class="inp" id="ccRet" type="number" step="0.01" min="0" max="100" value="${conPctTxt(c.rates?.ret??0.05)}"></label>
    <label class="fld"><span>مدة السداد (يوم)</span><input class="inp" id="ccPayDays" type="number" min="0" step="1" value="${Number(terms.paymentDays||0)}"></label>
    <label class="fld"><span>نسبة الدفعة المقدمة % (تُحسب من إجمالي العقد)</span><input class="inp" id="ccAdvancePct" type="number" min="0" max="100" step="0.01" value="${Number(terms.advancePct||0)}"></label>
    <label class="fld"><span>قيمة الدفعة المقدمة</span><input class="inp" id="ccAdvanceAmount" type="number" min="0" step="0.01" value="${Number(terms.advanceAmount||0)}"></label>
  </div>
  <h3>بنود العقد</h3>
  <div class="muted" style="margin:4px 0 8px">اربط كل بند بكود البند الفرعي الثابت بالمشروع. عند تحويل المناقصة إلى مشروع، استخدم نفس كود البند المنقول لضمان استمرار الربط.</div>
  <div style="overflow:auto"><table><thead><tr><th>من شجرة البنود</th><th>البند الرئيسي</th><th>كوده</th><th>البند الفرعي</th><th>كوده الثابت *</th><th>الوحدة</th><th>الكمية المتعاقد عليها</th><th>سعر الوحدة</th><th></th></tr></thead><tbody id="ccItems">${itemRows}</tbody></table></div>${typeof wTreeDL==="function"?wTreeDL():""}
  <div class="toolbar"><button type="button" onclick="conAddItemRow()">+ بند</button></div>
  <label class="fld" style="margin-top:10px"><span>شروط وملاحظات العقد</span><textarea class="inp" id="ccTermsNotes" rows="3">${escapeHtml(terms.notes||"")}</textarea></label>
  <div class="chip" style="display:block;margin-top:8px">إجمالي العقد: <b id="ccLiveTotal">${fmt(conContractTotal(c))}</b></div>
`,()=>conSaveContract(window._conDraft.id)?undefined:false);
}

function conItemRow(it={},i=0){
  const itemId=it.itemId||it.id||("ci"+Date.now().toString(36)+Math.random().toString(36).slice(2,7));
  return `<tr data-i="${i}" data-item-id="${escapeAttr(itemId)}" data-cost-item="${escapeAttr(it.costItemId||"")}">
  <td style="min-width:210px"><input class="ciTree${it.costItemId?" ok":""}" list="wtTreeDL" placeholder="🔎 اكتب اسم أو كود البند" value="${escapeHtml(typeof wTreeVal==="function"?wTreeVal(it.costItemId):"")}" onchange="wTreePick(this,'ci')" style="width:100%"></td><td><input class="ciMain" value="${escapeHtml(it.mainName||"")}"></td><td><input class="ciMainCode" value="${escapeHtml(it.mainCode||"")}"></td>
  <td><input class="ciSub" value="${escapeHtml(it.subName||"")}"></td><td><input class="ciSubCode" value="${escapeHtml(it.subCode||"")}" placeholder="كود ثابت"></td>
  <td><select class="ciUnit">${CON_UNITS.map(u=>`<option ${it.unit===u?"selected":""}>${u}</option>`).join("")}</select></td>
  <td><input class="ciQty" type="number" min="0" step="any" value="${it.qty??""}" oninput="conContractLiveTotal()"></td>
  <td><input class="ciPrice" type="number" min="0" step="any" value="${it.price??""}" oninput="conContractLiveTotal()"></td>
  <td><button type="button" onclick="this.closest('tr').remove();conContractLiveTotal()">×</button></td></tr>`;
}
function conAddItemRow(){ const tb=document.querySelector("#ccItems");if(tb){tb.insertAdjacentHTML("beforeend",conItemRow({},tb.rows.length));conContractLiveTotal();} }
function conContractLiveTotal(){const n=[...document.querySelectorAll("#ccItems tr")].reduce((s,tr)=>s+(Number(tr.querySelector(".ciQty")?.value)||0)*(Number(tr.querySelector(".ciPrice")?.value)||0),0);const el=document.getElementById("ccLiveTotal");if(el)el.textContent=fmt(n);}

function conKindSwap(id){ const k=document.querySelector("#ccKind").value; const parties=(k==="customer"?state.customers:state.suppliers)||[]; document.querySelector("#ccParty").innerHTML=parties.map(p=>`<option value="${p.id}">${escapeHtml(p.name)}</option>`).join(""); }
function conCollectItems(){
  const oldItems=(window._conDraft&&window._conDraft.items)||[];
  return [...document.querySelectorAll("#ccItems tr")].map((tr,i)=>{
    const subCode=tr.querySelector(".ciSubCode").value.trim();
    const prev=oldItems.find(x=>String(x.subCode||"")===subCode);
    return Object.assign({},prev||{}, {itemId:tr.dataset.itemId|| (prev&&prev.itemId)||("ci"+Date.now().toString(36)+i+Math.random().toString(36).slice(2,6)),
      mainName:tr.querySelector(".ciMain").value.trim(),mainCode:tr.querySelector(".ciMainCode").value.trim(),
      subName:tr.querySelector(".ciSub").value.trim(),subCode,unit:tr.querySelector(".ciUnit").value,
      qty:Number(tr.querySelector(".ciQty").value)||0,price:Number(tr.querySelector(".ciPrice").value)||0,
      budgetKey:(prev&&prev.budgetKey)||subCode,costItemId:tr.dataset.costItem||null});
  }).filter(it=>it.subName||it.qty||it.subCode);
}

function conContractProjectLink(){
  const sel=document.getElementById("ccProjectLink"),p=(state.conProjects||[]).find(x=>String(x.id)===String(sel&&sel.value));
  const name=document.getElementById("ccProject");if(name)name.value=p?(p.name||""):"";
}

function conSaveContract(id){
  const old=(state.conContracts||[]).find(x=>String(x.id)===String(id));
  const _act=old?"edit":"add";
  if(!can("conContracts",_act)){toast("لا تملك صلاحية "+(old?"التعديل":"الإضافة"),true);return false;}
  const items=conCollectItems();
  if(!items.length){toast("أضف بندًا واحدًا على الأقل",true);return false;}
  const projectId=document.querySelector("#ccProjectLink")?.value||"";
  const project=(state.conProjects||[]).find(p=>String(p.id)===String(projectId));
  if(!project){toast("اختار مشروعًا مسجلًا لربط العقد به",true);return false;}
  const partyKind=document.querySelector("#ccKind")?.value||"supplier";
  const partyId=document.querySelector("#ccParty")?.value||"";
  if(!partyId){toast("اختار العميل أو مقاول الباطن",true);return false;}
  const no=document.querySelector("#ccNo")?.value.trim()||"";
  if(!no){toast("رقم العقد مطلوب",true);return false;}
  if((state.conContracts||[]).some(x=>String(x.id)!==String(id)&&String(x.no||"").trim().toLowerCase()===no.toLowerCase())){toast("رقم العقد مستخدم بالفعل؛ اكتب رقمًا مختلفًا",true);return false;}
  const date=document.querySelector("#ccDate")?.value||"";
  const startDate=document.querySelector("#ccStart")?.value||date,endDate=document.querySelector("#ccEnd")?.value||"";
  if(!date||isNaN(new Date(date).getTime())){toast("تاريخ التعاقد غير صحيح",true);return false;}
  if(startDate&&endDate&&new Date(endDate)<new Date(startDate)){toast("تاريخ نهاية العقد يجب ألا يسبق تاريخ البداية",true);return false;}
  if(items.some(it=>!it.subName||!it.subCode||!(it.qty>0)||!(it.price>=0))){toast("كل بند يحتاج اسمًا وكودًا ثابتًا وكمية أكبر من صفر وسعرًا غير سالب",true);return false;}
  const codes=items.map(x=>String(x.subCode));if(new Set(codes).size!==codes.length){toast("يوجد كود بند فرعي مكرر داخل العقد",true);return false;}
  const rates={vat:(Number(document.querySelector("#ccVat")?.value)||0)/100,wh:(Number(document.querySelector("#ccWh")?.value)||0)/100,ret:(Number(document.querySelector("#ccRet")?.value)||0)/100};
  if(Object.values(rates).some(r=>r<0||r>1)){toast("النسب يجب أن تكون بين 0 و100",true);return false;}
  const terms={paymentDays:Math.max(0,Number(document.querySelector("#ccPayDays")?.value)||0),advancePct:Number(document.querySelector("#ccAdvancePct")?.value)||0,advanceAmount:Number(document.querySelector("#ccAdvanceAmount")?.value)||0,notes:document.querySelector("#ccTermsNotes")?.value.trim()||""};
  if(terms.advancePct<0||terms.advancePct>100||terms.advanceAmount<0){toast("راجع نسبة أو قيمة الدفعة المقدمة",true);return false;}
  if(terms.advancePct>0&&terms.advanceAmount>0){toast("حدد نسبة الدفعة المقدمة أو قيمتها، وليس الاثنين معًا",true);return false;}
  const nextStatus=document.querySelector("#ccStatus")?.value||"draft";
  if(old&&nextStatus==="cancelled"&&old.status!=="cancelled"){
    const activity=(state.conCerts||[]).filter(x=>String(x.contractId)===String(id));
    const hasExecution=Array.isArray(old.executionEntries)&&old.executionEntries.length>0;
    const hasSettlements=activity.some(x=>Array.isArray(x.settlements)&&x.settlements.length>0);
    if(activity.length||hasExecution||hasSettlements){toast("لا يمكن إلغاء عقد له مستخلصات أو تسويات أو حركات تنفيذ. سوِّ المستندات أولًا، أو اترك العقد بحالته مع توثيق الموقف.",true);return false;}
  }
  const contractCerts=(state.conCerts||[]).filter(y=>String(y.contractId)===String(id));
  for(const it of items){
    const approved=contractCerts.filter(y=>y.status==="approved").reduce((t,y)=>t+(y.lines||[]).filter(z=>String(z.subCode)===String(it.subCode)).reduce((u,z)=>u+(Number(z.curQty)||0),0),0);
    if(approved>it.qty+1e-9){toast("لا يمكن تقليل الكمية المتعاقد عليها تحت الكمية المعتمدة للبند "+it.subName,true);return false;}
  }
  // المستخلصات تحفظ الكميات فقط وتعتمد في الحساب على بيانات العقد؛ لذلك نقفل عناصر التسعير والهوية المالية بعد أول مستخلص حتى لا تتغير القيم التاريخية بأثر رجعي.
  if(old&&contractCerts.length){
    const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
    const oldItems=(old.items||[]).map(x=>({subCode:String(x.subCode||''),qty:Number(x.qty)||0,price:Number(x.price)||0})).sort((a,b)=>a.subCode.localeCompare(b.subCode));
    const newItems=items.map(x=>({subCode:String(x.subCode||''),qty:Number(x.qty)||0,price:Number(x.price)||0})).sort((a,b)=>a.subCode.localeCompare(b.subCode));
    const oldRates={vat:Number(old.rates?.vat)||0,wh:Number(old.rates?.wh)||0,ret:Number(old.rates?.ret)||0};
    const newRates={vat:Number(rates.vat)||0,wh:Number(rates.wh)||0,ret:Number(rates.ret)||0};
    const oldTerms={advancePct:Number(old.terms?.advancePct)||0,advanceAmount:Number(old.terms?.advanceAmount)||0};
    const newTerms={advancePct:Number(terms.advancePct)||0,advanceAmount:Number(terms.advanceAmount)||0};
    const identityChanged=String(old.projectId||'')!==String(project.id)||String(old.partyKind||'')!==String(partyKind)||String(old.partyId||'')!==String(partyId);
    if(identityChanged||!same(oldItems,newItems)||!same(oldRates,newRates)||!same(oldTerms,newTerms)){
      toast('لا يمكن تغيير المشروع أو الطرف أو بنود وأسعار العقد أو نسبه المالية بعد إنشاء مستخلص. التعديل مسموح للبيانات الوصفية والحالة فقط حتى لا تتغير حسابات المستخلصات السابقة.',true);return false;
    }
  }
  const now=new Date().toISOString();
  const snapshot=x=>x?{no:x.no,projectId:x.projectId,partyKind:x.partyKind,partyId:x.partyId,status:x.status,total:x.total,items:(x.items||[]).map(it=>({subCode:it.subCode,qty:it.qty,price:it.price}))}:null;
  const history=(old&&Array.isArray(old.history)?old.history.slice():[]);
  history.push({action:old?"edit":"create",at:now,before:snapshot(old),after:{no,projectId:project.id,partyKind,partyId,status:nextStatus,total:items.reduce((sum,it)=>sum+it.qty*it.price,0)}});
  const data={...(old||{}),id,no,project:project.name||"",projectId:project.id,partyKind,partyId,
    partyName:((partyKind==="customer"?state.customers:state.suppliers)||[]).find(x=>String(x.id)===String(partyId))?.name||"",
    contractType:partyKind==="customer"?"customer":"subcontract",workType:document.querySelector("#ccWork")?.value.trim()||"",classification:document.querySelector("#ccClass")?.value.trim()||"",
    date,startDate,endDate,status:nextStatus,rates,terms,items,history:history.slice(-50),
    total:items.reduce((sum,it)=>sum+it.qty*it.price,0),updatedAt:now,createdAt:(old&&old.createdAt)||now};
  if(old){const i=state.conContracts.findIndex(x=>String(x.id)===String(id));data.serverId=old.serverId;state.conContracts[i]=data;}else state.conContracts.push(data);
  saveState();igSyncPushBg("conContracts",data);toast("تم حفظ العقد وربطه بالمشروع والطرف والبنود");go("conContracts");return true;
}
/* removed:conDeleteContract */

/* ============ سجل التنفيذ الفعلي لبنود العقود ============
   التنفيذ سجل مستقل عن المستخلصات: لا ينشئ مستخلصًا ولا قيدًا ولا سند صرف. */
function conExecutionSummary(c){
 const entries=Array.isArray(c&&c.executionEntries)?c.executionEntries:[];
 const qtyByCode={}; entries.forEach(e=>{const k=String(e.subCode||'');qtyByCode[k]=(qtyByCode[k]||0)+(Number(e.qty)||0);});
 let assigned=0,executed=0,assignedValue=0,executedValue=0,weightedPct=0,weightedCount=0;
 (c&&c.items||[]).forEach(it=>{
  const q=qtyByCode[String(it.subCode)]||0,aq=Math.max(0,Number(it.qty)||0),price=Math.max(0,Number(it.price)||0);
  assigned+=aq;executed+=q;
  if(aq>0){const pct=Math.min(1,q/aq);if(price>0){assignedValue+=aq*price;executedValue+=Math.min(q,aq)*price;}else{weightedPct+=pct;weightedCount++;}}
 });
 const valuePct=assignedValue>0?executedValue/assignedValue*100:null;
 const pct=valuePct!==null?valuePct:(weightedCount?weightedPct/weightedCount*100:0);
 return {assigned,executed,value:executedValue,assignedValue,executedValue,pct,qtyByCode};
}
function conExecutionRow(c,e={}){
 const opts=(c.items||[]).map(it=>`<option value="${escapeAttr(it.subCode)}" ${String(it.subCode)===String(e.subCode||'')?'selected':''}>${escapeHtml(it.mainName||'')} — ${escapeHtml(it.subName||'')} (${escapeHtml(it.subCode||'')})</option>`).join('');
 return `<tr data-id="${escapeAttr(e.id||'')}"><td><input class="ce-date" type="date" value="${escapeAttr(e.date||today())}"></td><td><select class="ce-sub">${opts}</select></td><td><input class="ce-qty" type="number" min="0.000001" step="any" value="${e.qty??''}" style="width:110px"></td><td><input class="ce-note" value="${escapeAttr(e.note||'')}" style="min-width:140px"></td><td><button type="button" class="btn ghost sm" onclick="this.closest('tr').remove()">حذف</button></td></tr>`;
}
function conExecutionAddRow(){const c=conContract(window._conExecutionContractId);const tb=document.querySelector('#ceRows');if(c&&tb)tb.insertAdjacentHTML('beforeend',conExecutionRow(c));}
function conExecutionForm(id){
 const c=conContract(id);if(!c)return;
 if(!can('conContracts','edit')){toast('لا تملك صلاحية تسجيل تنفيذ العقد',true);return;}
 if(!(c.items||[]).length){toast('العقد لا يحتوي على بنود',true);return;}
 window._conExecutionContractId=id;
 const summary=conExecutionSummary(c);
 const rows=(c.executionEntries||[]).map(e=>conExecutionRow(c,e)).join('');
 openModal('سجل التنفيذ الفعلي — '+escapeHtml(c.no||''),`<style>#modalBackdrop .modal{max-width:96vw;width:1050px}</style>
 <div class="chip" style="display:block;margin-bottom:10px">المشروع: ${escapeHtml(c.project||'—')} · إجمالي الكميات المسجلة: ${fmt(summary.executed)} · قيمة التنفيذ المرجحة: ${fmt(summary.executedValue)} من ${fmt(summary.assignedValue)} · نسبة الإنجاز بالقيمة: ${summary.pct.toFixed(1)}%</div>
 <div class="chip warn" style="display:block;margin-bottom:10px">هذا سجل متابعة ميدانية مستقل عن المستخلصات المعتمدة. التسجيل هنا لا ينشئ مستخلصًا أو قيدًا محاسبيًا أو سند صرف.</div>
 <div style="overflow:auto"><table><thead><tr><th>تاريخ التنفيذ</th><th>بند العقد</th><th>الكمية المنفذة</th><th>ملاحظات</th><th></th></tr></thead><tbody id="ceRows">${rows}</tbody></table></div>
 <div class="toolbar"><button type="button" class="btn" onclick="conExecutionAddRow()">+ إضافة حركة تنفيذ</button></div>`,()=>conExecutionSave(id)?undefined:false);
}
function conExecutionSave(id){
 const c=conContract(id);if(!c)return false;
 if(!can('conContracts','edit')){toast('لا تملك صلاحية تسجيل تنفيذ العقد',true);return false;}
 if(c.status==='cancelled'){toast('لا يمكن تسجيل تنفيذ على عقد ملغي',true);return false;}
 const entries=[...document.querySelectorAll('#ceRows tr')].map(tr=>({id:tr.dataset.id||('ce'+Date.now().toString(36)+Math.random().toString(36).slice(2,7)),date:tr.querySelector('.ce-date').value,subCode:tr.querySelector('.ce-sub').value,qty:Number(tr.querySelector('.ce-qty').value),note:tr.querySelector('.ce-note').value.trim()}));
 if(entries.some(e=>!e.date||isNaN(new Date(e.date).getTime())||!e.subCode||!Number.isFinite(e.qty)||e.qty<=0)){toast('راجع حركات التنفيذ: التاريخ والبند مطلوبان والكمية يجب أن تكون أكبر من صفر',true);return false;}
 const itemMap=new Map((c.items||[]).map(it=>[String(it.subCode),it]));
 if(entries.some(e=>!itemMap.has(String(e.subCode)))){toast('يوجد بند تنفيذ غير موجود في العقد',true);return false;}
 const totals={};entries.forEach(e=>totals[String(e.subCode)]=(totals[String(e.subCode)]||0)+e.qty);
 for(const [code,qty] of Object.entries(totals)){
  const assigned=Math.max(0,Number(itemMap.get(code)?.qty)||0);
  if(qty>assigned+0.000001){toast('إجمالي التنفيذ للبند '+code+' ('+fmt(qty)+') أكبر من الكمية المسندة ('+fmt(assigned)+')',true);return false;}
 }
 const next=Object.assign({},c,{executionEntries:entries,updatedAt:new Date().toISOString()});
 const i=(state.conContracts||[]).findIndex(x=>String(x.id)===String(id));if(i<0)return false;
 next.serverId=state.conContracts[i].serverId;state.conContracts[i]=next;saveState();igSyncPushBg('conContracts',next);
 try{audit('con_execution_update','تحديث سجل التنفيذ للعقد '+String(c.no||c.id)+' — عدد الحركات: '+entries.length);}catch(_){}
 toast('تم حفظ سجل التنفيذ ومزامنة العقد');go('conContracts');return true;
}

/* ============ تكامل الأنظمة مع المقاولات — إعداد مستقل لكل نظام وعلى مستوى الشركة ============
   الافتراضي مغلق. لا يتم تغيير دورة النظام المصدر عند إيقاف التكامل.
   التخزين في con_integration_settings (company_id + id) ويخضع لعزل الشركات في Supabase. */
const CON_INTEGRATION_DEFAULTS={purchases:false,payments:false,inventory:false,sales:false,accounting:false};
let conIntegrationSettings={...CON_INTEGRATION_DEFAULTS},conIntegrationLoaded=false,conIntegrationLoading=false,conIntegrationError="";
function conIntegrationEnabled(k){return conIntegrationLoaded&&conIntegrationSettings[k]===true;}
/* ربط أوامر البيع بالمشروع/العقد/البند — بيانات مرجعية داخل data الخاصة بأمر البيع، ولا تنشئ مستخلصًا أو قيدًا. */
function soConIntegrationHtml(d){
 if(!conIntegrationEnabled("sales"))return "";
 const projects=state.conProjects||[], pid=String(d&&d.projectId||""), contracts=(state.conContracts||[]).filter(c=>String(c.projectId||"")===pid&&c.partyKind==="customer"), cid=String(d&&d.contractId||""), p=projects.find(x=>String(x.id)===pid), items=p&&Array.isArray(p.budgetItems)?p.budgetItems:[];
 return `<div class="card" style="margin-top:10px;border:1px dashed var(--line-2)"><div class="head"><h3>ربط أمر البيع بمشروع مقاولات</h3><span class="chip">تكامل اختياري</span></div><div class="body"><div class="fgrid">
 <div class="fld"><label>مشروع المقاولات</label><select class="inp" id="soConProject" onchange="soConPickProject(this.value)"><option value="">— بدون ربط —</option>${projects.filter(x=>x.status!=='completed').map(x=>`<option value="${escapeAttr(x.id)}" ${String(x.id)===pid?'selected':''}>${escapeHtml((x.no||'')+' — '+(x.name||''))}</option>`).join('')}</select></div>
 <div class="fld"><label>عقد العميل</label><select class="inp" id="soConContract" onchange="soDraft.contractId=this.value;soConRefreshBudget()"><option value="">— اختر العقد —</option>${contracts.map(c=>`<option value="${escapeAttr(c.id)}" ${String(c.id)===cid?'selected':''}>${escapeHtml((c.no||'')+' — '+(c.partyName||c.project||''))}</option>`).join('')}</select></div>
 <div class="fld"><label>بند المشروع</label><select class="inp" id="soConBudget" onchange="soDraft.budgetKey=this.value"><option value="">— بدون تحديد بند —</option>${items.map((b,i)=>`<option value="${escapeAttr(b.budgetKey||('B'+pid+'_'+(i+1)))}" ${String(b.budgetKey||'')===String(d&&d.budgetKey||'')?'selected':''}>${escapeHtml([b.mainName,b.subName].filter(Boolean).join(' / '))}</option>`).join('')}</select></div>
 </div><p class="muted" style="margin:8px 0 0">الربط مرجعي لأمر البيع فقط. لا يحوّل أمر البيع إلى مستخلص ولا يسجل إيرادًا محاسبيًا أو تحصيلًا تلقائيًا.</p></div></div>`;
}
function soConPickProject(pid){
 soDraft.projectId=String(pid||"");soDraft.contractId="";soDraft.budgetKey="";
 const p=(state.conProjects||[]).find(x=>String(x.id)===String(pid));
 const contracts=(state.conContracts||[]).filter(c=>String(c.projectId||"")===String(pid)&&c.partyKind==="customer");
 const c=document.getElementById('soConContract'),b=document.getElementById('soConBudget');
 if(c)c.innerHTML='<option value="">— اختر العقد —</option>'+contracts.map(x=>`<option value="${escapeAttr(x.id)}">${escapeHtml((x.no||'')+' — '+(x.partyName||x.project||''))}</option>`).join('');
 if(b)b.innerHTML='<option value="">— بدون تحديد بند —</option>'+(p&&Array.isArray(p.budgetItems)?p.budgetItems:[]).map((x,i)=>`<option value="${escapeAttr(x.budgetKey||('B'+pid+'_'+(i+1)))}">${escapeHtml([x.mainName,x.subName].filter(Boolean).join(' / '))}</option>`).join('');
}
function soConRefreshBudget(){const sel=document.getElementById('soConBudget');if(!sel)return;const p=(state.conProjects||[]).find(x=>String(x.id)===String(soDraft.projectId||''));const items=p&&Array.isArray(p.budgetItems)?p.budgetItems:[];sel.innerHTML='<option value="">— بدون تحديد بند —</option>'+items.map((x,i)=>`<option value="${escapeAttr(x.budgetKey||('B'+p.id+'_'+(i+1)))}">${escapeHtml([x.mainName,x.subName].filter(Boolean).join(' / '))}</option>`).join('');}
function conProjectLinkedSalesOrders(p){
 return conIntegrationEnabled('sales')?(state.saleOrders||[]).filter(o=>o&&String(o.projectId||'')===String(p&&p.id||'')).map(o=>({id:o.id,no:o.orderNo||'',date:o.date||'',customer:o.customer||'',contractId:o.contractId||'',budgetKey:o.budgetKey||'',approved:!!(o.appr&&o.appr.status==='approved')})):[];
}
async function conAccountingReconcile(){
 if(!conIntegrationEnabled('accounting')){toast('فعّل تكامل الحسابات من إعدادات المقاولات أولًا',true);return;}
 const src=[],purchaseIds=[];
 (state.conProjects||[]).forEach(p=>{
  const pur=conProjectLinkedPurchaseCosts(p);
  pur.forEach(d=>{purchaseIds.push(String(d.id));src.push({project:p,kind:'فاتورة مشتريات',no:d.docNo,date:d.date,sourceId:String(d.id),entryId:''});});
  conProjectLinkedExpensePayments(p).forEach(d=>src.push({project:p,kind:'سند صرف',no:d.no,date:d.date,sourceId:String(d.id||''),entryId:d.postedEntryId||''}));
 });
 /* مرجع قيد فاتورة المشتريات يؤخذ من سجل Supabase نفسه، وليس من نسخة الواجهة المؤقتة فقط. */
 const uniquePurchaseIds=[...new Set(purchaseIds.filter(Boolean))],purchaseEntryIds=new Map();
 for(let i=0;i<uniquePurchaseIds.length;i+=300){
  const r=await sb.from('purchase_invoices').select('id,gl_entry_id').in('id',uniquePurchaseIds.slice(i,i+300));
  if(r.error){toast('تعذر قراءة مراجع قيود فواتير المشتريات: '+r.error.message,true);return;}
  (r.data||[]).forEach(x=>purchaseEntryIds.set(String(x.id),String(x.gl_entry_id||'')));
 }
 src.forEach(x=>{if(x.kind==='فاتورة مشتريات')x.entryId=purchaseEntryIds.get(x.sourceId)||'';});
 const ids=[...new Set(src.map(x=>String(x.entryId||'')).filter(Boolean))],found=new Map();
 for(let i=0;i<ids.length;i+=300){
  const r=await sb.from('gl_entries').select('id,entry_no,entry_date,status,total_debit,total_credit').in('id',ids.slice(i,i+300));
  if(r.error){toast('تعذر قراءة القيود المرحلة: '+r.error.message,true);return;}
  (r.data||[]).forEach(x=>found.set(String(x.id),x));
 }
 const refCounts={};src.forEach(x=>{const id=String(x.entryId||'');if(id)refCounts[id]=(refCounts[id]||0)+1;});
 const rows=src.map(x=>{const e=found.get(String(x.entryId||'')),uses=refCounts[String(x.entryId||'')]||0;return {...x,e,duplicateRef:!!x.entryId&&uses>1,refUses:uses};});
 const duplicateCount=Object.values(refCounts).filter(n=>n>1).length;
 const missingRef=rows.filter(x=>!x.entryId).length,missingEntry=rows.filter(x=>x.entryId&&!x.e).length,notPosted=rows.filter(x=>x.e&&x.e.status!=='posted').length;
 const html=`<div class="chip" style="display:block;margin-bottom:10px">مراجعة مرجعية للقيود التي أنشأتها الأنظمة الأصلية. مرجع فاتورة المشتريات يُقرأ من سجل الفاتورة في Supabase، ولا يضيف التقرير أي تكلفة أو قيد جديد. تكرار المرجع تنبيه للمراجعة وليس حكمًا تلقائيًا بوجود قيد خاطئ.</div><div class="tbl-wrap"><table style="min-width:1050px"><thead><tr><th>المشروع</th><th>المصدر</th><th>رقم المستند</th><th>تاريخ المستند</th><th>رقم القيد</th><th>تاريخ القيد</th><th>حالة القيد</th><th>تكرار المرجع</th><th>مدين</th><th>دائن</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${escapeHtml(x.project.no||x.project.name||'')}</td><td>${x.kind}</td><td>${escapeHtml(x.no||'')}</td><td>${escapeHtml(x.date||'')}</td><td>${escapeHtml(x.e&&x.e.entry_no||x.entryId||'—')}</td><td>${escapeHtml(x.e&&x.e.entry_date||'')}</td><td>${x.e?(x.e.status==='posted'?'مرحّل':'غير مرحّل'):x.entryId?'مرجع القيد غير موجود':'لا يوجد مرجع قيد'}</td><td>${x.duplicateRef?'مستخدم في '+x.refUses+' مستندات':'—'}</td><td class="num">${fmt(x.e&&x.e.total_debit||0)}</td><td class="num">${fmt(x.e&&x.e.total_credit||0)}</td></tr>`).join('')||'<tr><td colspan="10">لا توجد فواتير مشتريات أو سندات صرف مرتبطة بتكامل المقاولات</td></tr>'}</tbody></table></div><p class="muted">عدد المستندات: ${rows.length} · قيود موجودة: ${rows.filter(x=>x.e).length} · مستندات بلا مرجع قيد: ${missingRef} · مراجع لا يوجد لها قيد: ${missingEntry} · قيود غير مرحلة: ${notPosted} · أرقام قيود مرتبطة بأكثر من مستند: ${duplicateCount}</p>`;
 openModal('مراجعة ربط قيود المقاولات',html,()=>true);
}
function conProjectAccountCoverage(p){
 const items=Array.isArray(p&&p.budgetItems)?p.budgetItems:[],cats=['works','materials','labor','equipment','expenses'],out=[];
 items.forEach((b,i)=>cats.forEach(k=>{const c=b.costBreakdown&&b.costBreakdown[k]||{},amount=(Number(c.qty)||0)*(Number(c.price)||0);if(amount>0)out.push({budget:[b.mainName,b.subName].filter(Boolean).join(' / ')||('بند '+(i+1)),category:k,amount,accountId:c.accountId||'',account:(glState.accounts||[]).find(a=>String(a.id)===String(c.accountId||''))||null});}));
 return out;
}
let conInventoryLinks=[];
async function conInventoryLinksLoad(force=false){
 if(!conIntegrationEnabled('inventory')){conInventoryLinks=[];return true;}
 try{const r=await sb.from('con_inventory_links').select('*').eq('company_id',String(CUR_CO||'01')).eq('status','posted');if(r.error)throw r.error;conInventoryLinks=r.data||[];return true;}
 catch(e){conInventoryLinks=[];conIntegrationError='تعذر تحميل ربط المخازن: '+String(e.message||e);return false;}
}
function invConIssueFieldsHtml(){
 if(!conIntegrationEnabled('inventory'))return '';
 const projects=state.conProjects||[];
 return `<div class="card" style="margin:10px 0;border:1px dashed var(--line-2)"><b>ربط صرف الخامات بمشروع مقاولات</b><div class="fgrid" style="margin-top:8px"><div class="fld"><label>المشروع</label><select class="inp" id="inv_issue_project" onchange="invConPickProject(this.value)"><option value="">— صرف عادي بدون ربط —</option>${projects.filter(p=>p.status!=='completed').map(p=>`<option value="${escapeAttr(p.id)}">${escapeHtml((p.no||'')+' — '+(p.name||''))}</option>`).join('')}</select></div><div class="fld"><label>بند المشروع</label><select class="inp" id="inv_issue_budget" onchange="invConShowAccount()"><option value="">— اختر المشروع أولًا —</option></select></div><div class="fld"><label>حساب تكلفة الخامات</label><input class="inp" id="inv_issue_account" readonly placeholder="يظهر من إعداد البند"></div></div><p class="muted">لا يتم ربط الصرف إلا بعد حفظ سجل الربط المرجعي، وتُقرأ تكلفة حركة المخزون المرحلة فقط.</p></div>`;
}
function invConPickProject(pid){
 const p=(state.conProjects||[]).find(x=>String(x.id)===String(pid)),b=document.getElementById('inv_issue_budget');if(!b)return;
 b.innerHTML='<option value="">— اختر بند المشروع —</option>'+(p&&Array.isArray(p.budgetItems)?p.budgetItems:[]).map((x,i)=>`<option value="${escapeAttr(x.budgetKey||('B'+pid+'_'+(i+1)))}">${escapeHtml([x.mainName,x.subName].filter(Boolean).join(' / '))}</option>`).join('');
 const a=document.getElementById('inv_issue_account');if(a)a.value='';
}
function invConShowAccount(){
 const pid=document.getElementById('inv_issue_project')?.value||'',key=document.getElementById('inv_issue_budget')?.value||'',p=(state.conProjects||[]).find(x=>String(x.id)===pid),b=p&&(p.budgetItems||[]).find((x,i)=>String(x.budgetKey||('B'+pid+'_'+(i+1)))===key),id=b&&b.costBreakdown&&b.costBreakdown.materials&&b.costBreakdown.materials.accountId||'',a=(glState.accounts||[]).find(x=>String(x.id)===String(id));
 const el=document.getElementById('inv_issue_account');if(el)el.value=a?(a.account_code||'')+' — '+(a.account_name||''):id?'الحساب غير محمل أو غير موجود':'لا يوجد حساب خامات محدد';
}
function conProjectLinkedInventoryCosts(p){
 return conIntegrationEnabled('inventory')?conInventoryLinks.filter(x=>x&&x.status==='posted'&&String(x.project_id||'')===String(p&&p.id||'')).map(x=>({id:x.id,sourceId:x.source_id,budgetKey:x.budget_key||'',amount:Number(x.amount)||0,quantity:Number(x.quantity)||0,accountId:x.account_id||'',date:x.metadata&&x.metadata.movement_date||''})):[];
}
async function conInventoryRetryPending(){
 if(!conIntegrationEnabled('inventory')){toast('فعّل تكامل المخازن بعد تجهيز جدول الربط أولًا',true);return;}
 const companyId=String(CUR_CO||'01');
 const r=await sb.from('con_inventory_links').select('*').eq('company_id',companyId).eq('status','pending');
 if(r.error){toast('تعذر قراءة الروابط المعلقة: '+r.error.message,true);return;}
 let done=0,miss=0,review=0;
 for(const x of (r.data||[])){
  try{
   // لا نعتمد تكلفة قبل التأكد من وجود المشروع والبند وحساب الخامات نفسه.
   const project=(state.conProjects||[]).find(p=>String(p.id)===String(x.project_id));
   if(!project){review++;continue;}
   const bi=(project.budgetItems||[]).find((b,i)=>String(b.budgetKey||('B'+project.id+'_'+(i+1)))===String(x.budget_key||''));
   const expectedAccount=bi&&bi.costBreakdown&&bi.costBreakdown.materials&&bi.costBreakdown.materials.accountId;
   if(!bi||!x.account_id||String(expectedAccount||'')!==String(x.account_id)){review++;continue;}
   const ar=await sb.from('gl_accounts').select('id,is_active,is_group,allow_posting').eq('id',x.account_id).limit(1);
   if(ar.error||!(ar.data||[]).length){review++;continue;}
   const a=ar.data[0];if(a.is_active===false||a.is_group===true||a.allow_posting===false){review++;continue;}
   const m=await sb.from('inventory_movements').select('qty,total_cost,unit_cost').eq('source_id',x.source_id).eq('movement_type','issue');
   if(m.error||!(m.data||[]).length||(m.data||[]).some(z=>!Number.isFinite(Number(z.total_cost))||Number(z.total_cost)<0)){miss++;continue;}
   // يمنع مضاعفة التكلفة لو ظهر أكثر من رابط لنفس حركة الصرف؛ يلزم فحص يدوي بدل تكرار الإجمالي.
   const dup=await sb.from('con_inventory_links').select('id').eq('company_id',companyId).eq('source_type',x.source_type||'inventory_issue').eq('source_id',x.source_id);
   if(dup.error||((dup.data||[]).length!==1)){review++;continue;}
   const amount=(m.data||[]).reduce((sum,z)=>sum+Number(z.total_cost),0);
   if(!Number.isFinite(amount)||amount<0){miss++;continue;}
   const u=await sb.from('con_inventory_links').update({amount,status:'posted',updated_at:new Date().toISOString()}).eq('id',x.id).eq('company_id',companyId).eq('status','pending');
   if(u.error)miss++;else done++;
  }catch(_){miss++;}
 }
 await conInventoryLinksLoad(true);
 toast('إعادة المزامنة: '+done+' تم ربطها، '+miss+' تحتاج إعادة محاولة، '+review+' تحتاج مراجعة الربط/الحساب.',(miss+review)>0);
 if(currentPage==='conIntegration')go('conIntegration');
}
async function conIntegrationLoad(force=false){
 if(conIntegrationLoading||(!force&&conIntegrationLoaded))return;
 conIntegrationLoading=true;
 try{
  const r=await sb.from("con_integration_settings").select("data").eq("company_id",String(CUR_CO||"01")).eq("id","main").limit(1);
  if(r.error)throw r.error;
  const row=(r.data||[])[0];
  conIntegrationSettings=Object.assign({},CON_INTEGRATION_DEFAULTS,(row&&row.data)||{});
  Object.keys(CON_INTEGRATION_DEFAULTS).forEach(k=>conIntegrationSettings[k]=conIntegrationSettings[k]===true);
  conIntegrationLoaded=true;conIntegrationError="";
  if(conIntegrationSettings.inventory===true)await conInventoryLinksLoad(true);else conInventoryLinks=[];
  try{localStorage.setItem("ig_con_integrations"+CO_SFX,JSON.stringify(conIntegrationSettings));}catch(_){}
 }catch(e){
  conIntegrationError=String(e&&e.message||e);
  try{const cached=JSON.parse(localStorage.getItem("ig_con_integrations"+CO_SFX)||"{}");conIntegrationSettings=Object.assign({},CON_INTEGRATION_DEFAULTS,cached); }catch(_){}
  /* لا نفتح أي تكامل عند فشل قراءة إعدادات الشركة */
  Object.keys(CON_INTEGRATION_DEFAULTS).forEach(k=>{if(conIntegrationSettings[k]!==true)conIntegrationSettings[k]=false;});
  conIntegrationLoaded=false;
 }finally{conIntegrationLoading=false;}
}
async function conIntegrationSave(key,value){
 if(!Object.prototype.hasOwnProperty.call(CON_INTEGRATION_DEFAULTS,key))return false;
 if(key==='inventory'&&value){const chk=await sb.from('con_inventory_links').select('id').eq('company_id',String(CUR_CO||'01')).limit(1);if(chk.error){toast('لا يمكن تفعيل تكامل المخازن قبل تشغيل سكربت إنشاء جدول con_inventory_links: '+chk.error.message,true);return false;}}
 const next=Object.assign({},conIntegrationSettings,{[key]:!!value});
 try{
  const r=await sb.from("con_integration_settings").upsert({id:"main",company_id:String(CUR_CO||"01"),data:next,updated_at:new Date().toISOString()},{onConflict:"company_id,id"});
  if(r.error)throw r.error;
  conIntegrationSettings=next;conIntegrationLoaded=true;conIntegrationError="";
  if(key==='inventory'){if(value)await conInventoryLinksLoad(true);else conInventoryLinks=[];}
  try{localStorage.setItem("ig_con_integrations"+CO_SFX,JSON.stringify(next));}catch(_){}
  toast("تم حفظ إعداد التكامل لهذه الشركة");
  if(currentPage==="conIntegration")go("conIntegration");
  return true;
 }catch(e){toast("لم يتم حفظ إعداد التكامل على السيرفر: "+String(e&&e.message||e),true);return false;}
}
function viewConIntegration(){
 if(!conIntegrationLoaded){conIntegrationLoad().then(()=>{if(currentPage==="conIntegration")go("conIntegration");});return `<h2>إعدادات تكامل الأنظمة</h2><div class="card" style="padding:16px">${conIntegrationLoading?"جاري تحميل إعدادات الشركة من Supabase…":"تعذر تحميل إعدادات التكامل. كل الروابط تظل متوقفة لحين نجاح الاتصال."}${conIntegrationError?`<p class="muted">${escapeHtml(conIntegrationError)}</p><button class="btn" onclick="conIntegrationLoad(true).then(()=>go('conIntegration'))">إعادة المحاولة</button>`:""}</div>`;}
 const rows=[
  ["purchases","المشتريات","ربط فواتير المشتريات المرحلة بالمشروع كمصدر تكلفة. لا يتم إنشاء قيد إضافي."],
  ["payments","سندات الصرف","ربط سندات التسويات/المصروفات المرحلة بالمشروع فقط. سداد فواتير الموردين لا يعاد احتسابه."],
  ["inventory","المخازن","قيد التجهيز — لن يُفعّل قبل إنشاء ربط ذري محفوظ مع حركة المخزون المرحلة وحماية التكلفة من التكرار."],
  ["sales","المبيعات","ربط مرجعي لأمر البيع بمشروع وعقد عميل وبند. لا يحتسب إيرادًا ولا ينشئ مستخلصًا أو قيدًا."],
  ["accounting","الحسابات","مراجعة مرجع القيود المرحلة المرتبطة بالمشتريات والصرف. قراءة فقط ولا تضيف تكلفة أو قيدًا جديدًا."]
 ];
 return `<h2>إعدادات تكامل الأنظمة</h2>${conLocalNote()}<div class="card" style="padding:14px;margin-bottom:12px"><b>إعدادات مستقلة للشركة الحالية</b><p class="muted">كل نظام يعمل بصورة مستقلة. عند إيقاف التكامل لا تظهر حقول ربط المقاولات داخل النظام المصدر ولا تدخل بياناته في مؤشرات المقاولات. التفعيل لا يغيّر الترحيل المحاسبي ولا ينشئ قيودًا جديدة.</p></div><div class="card"><div class="tbl-wrap"><table style="min-width:680px"><thead><tr><th>النظام</th><th>وظيفة التكامل</th><th>الحالة</th></tr></thead><tbody>${rows.map(([k,n,d])=>{const ready=k==="purchases"||k==="payments"||k==="sales"||k==="inventory"||k==="accounting";return `<tr><td><b>${n}</b></td><td>${d}</td><td>${ready?`<label style="display:flex;align-items:center;gap:8px"><input type="checkbox" ${conIntegrationSettings[k]===true?"checked":""} onchange="conIntegrationSave('${k}',this.checked)"><b>${conIntegrationSettings[k]===true?"مفعّل":"متوقف"}</b></label>`:`<span class="muted">قيد التجهيز</span>`}</td></tr>`}).join("")}</tbody></table></div></div><div class="toolbar" style="margin-top:10px"><button class="btn sm" onclick="conInventoryRetryPending()">إعادة مزامنة روابط صرف المخازن المعلقة</button><button class="btn sm" onclick="conAccountingReconcile()">مراجعة مراجع القيود المرحلة</button><button class="btn sm" onclick="conDatabaseReadinessAudit()">فحص قراءة جداول Supabase</button></div><div class="muted" style="margin-top:10px">ملاحظة: تفعيل المفتاح يتيح التكامل المجهز لهذا النظام فقط. الأنظمة التي لم تُستكمل نقطة ربطها لن تُغيّر شاشة العمل فيها لمجرد تشغيل المفتاح.</div>`;
}
conIntegrationLoad().then(()=>{if(["conProjects","conContracts","conCerts"].includes(currentPage))go(currentPage);});
/* ============ المناقصات + متابعة المشاريع (من طلب المستخدم: "من نظام المناقصات لغاية متابعة المشاريع لغاية متابعة المستخلصات") ============ */
if(!state.conTenders) state.conTenders=[];
if(!state.conProjects) state.conProjects=[];
const CON_TENDER_ST={draft:"إعداد",submitted:"تم التقديم",won:"فزنا",lost:"لم نفز"};
function conTender(id){ return (state.conTenders||[]).find(t=>t.id===id); }
function conTenderCost(it){ const c=it&&it.costBreakdown||{}; return ["works","materials","labor","equipment","expenses"].reduce((a,k)=>a+(+(c[k]&&c[k].qty||0))*(+(c[k]&&c[k].price||0)),0); }
function conTenderItemCost(it){ return conTenderCost(it); }
function conTenderTotal(t){ return (t.items||[]).reduce((s,it)=>s+(+(it.qty||0))*(+(it.price||0)),0); }
function conTenderEstimated(t){ return (t.items||[]).reduce((s,it)=>s+(it.costTotal!=null?+it.costTotal:conTenderItemCost(it)),0); }
function conTenderMargin(t){ const offer=conTenderTotal(t),cost=conTenderEstimated(t); return offer-cost; }
async function conEnsureAccounts(){
 if(Array.isArray(glState.accounts)&&glState.accounts.length)return glState.accounts;
 const r=await sb.from('gl_accounts').select('id,account_code,account_name,parent_id,is_active,is_group,allow_posting').order('account_code');
 if(r.error)throw r.error;glState.accounts=r.data||[];return glState.accounts;
}
function conCostAccountOptions(selected){
 const accounts=(glState.accounts||[]).filter(a=>a.is_active!==false&&!a.is_group&&a.allow_posting!==false);
 return `<option value="">— اختر حساب التكلفة —</option>`+accounts.map(a=>`<option value="${escapeAttr(a.id)}" ${String(a.id)===String(selected||'')?'selected':''}>${escapeHtml((a.account_code||'')+' — '+(a.account_name||''))}</option>`).join('');
}
function conTenderRow(it={},i=0){ const c=it.costBreakdown||{}; const cat=(k,label)=>`<td style="min-width:180px"><div style="font-weight:700;margin-bottom:4px">${label}</div><input class="tnc-${k}-q" type="number" step="any" min="0" placeholder="كمية" value="${c[k]?.qty??''}" style="width:72px"><input class="tnc-${k}-p" type="number" step="any" min="0" placeholder="سعر" value="${c[k]?.price??''}" style="width:82px"><select class="inp tnc-${k}-a" style="width:175px;margin-top:5px">${conCostAccountOptions(c[k]?.accountId)}</select></td>`;
 return `<tr class="tn-cost-row" data-cost-item="${escapeHtml(it.costItemId||'')}"><td style="min-width:210px"><input class="tn-tree${it.costItemId?' ok':''}" list="wtTreeDL" placeholder="🔎 اكتب اسم أو كود البند" value="${escapeHtml(typeof wTreeVal==='function'?wTreeVal(it.costItemId):'')}" onchange="wTreePick(this,'tn')" style="width:100%"></td><td><input class="tn-main" value="${escapeHtml(it.mainName||'')}"></td><td><input class="tn-sub" value="${escapeHtml(it.subName||'')}"></td><td><input class="tn-unit" value="${escapeHtml(it.unit||'مقطوعية')}" style="width:85px"></td><td><input class="tn-qty" type="number" min="0" step="any" value="${it.qty??''}" style="width:80px"></td><td><input class="tn-price" type="number" min="0" step="any" value="${it.price??''}" style="width:90px"></td>${cat('works','الأعمال')}${cat('materials','الخامات')}${cat('labor','العمالة')}${cat('equipment','المعدات')}${cat('expenses','المصروفات')}<td><button type="button" onclick="this.closest('tr').remove()">×</button></td></tr>`; }
function viewConTenders(){
 return `<h2>المناقصات</h2>${conLocalNote()}<div class="toolbar no-print"><button class="btn primary" onclick="conTenderForm()">+ مناقصة جديدة</button></div>
 <div class="card"><table><thead><tr><th>رقم المناقصة</th><th>المشروع</th><th>العميل</th><th>تاريخ التقديم</th><th>البنود</th><th>التكلفة التقديرية</th><th>قيمة العرض</th><th>الفرق</th><th>الحالة</th><th></th></tr></thead><tbody>
 ${(state.conTenders||[]).map(t=>{const cu=(state.customers||[]).find(x=>String(x.id)===String(t.clientId));return `<tr><td>${escapeHtml(t.no||'')}</td><td>${escapeHtml(t.name||'')}</td><td>${escapeHtml(cu?cu.name:(t.clientName||'—'))}</td><td>${t.date||''}</td><td>${(t.items||[]).length}</td><td class="num">${fmt(conTenderEstimated(t))}</td><td class="num">${fmt(conTenderTotal(t))}</td><td class="num">${fmt(conTenderMargin(t))}</td><td>${CON_TENDER_ST[t.status]||t.status}${t.projectId?' · تم التحويل لمشروع':''}</td><td><button class="btn sm" onclick="conTenderForm('${t.id}')">تعديل</button> ${t.status==='won'&&!t.projectId?`<button class="btn primary sm" onclick="conTenderAward('${t.id}')">تحويل لمشروع</button>`:''}</td></tr>`}).join('')||'<tr><td colspan="10">لا توجد مناقصات بعد</td></tr>'}</tbody></table></div>`;
}
async function conTenderForm(id){
 try{await conEnsureAccounts();}catch(e){toast('تعذر تحميل شجرة الحسابات: '+String(e.message||e),true);return;}
 const t=id?conTender(id):{id:'tn'+Date.now(),no:'TN-'+((state.conTenders||[]).length+1),date:today(),status:'draft',items:[]}; const customers=state.customers||[];
 openModal(id?'تعديل مناقصة':'مناقصة جديدة',`<style>#modalBackdrop .modal{max-width:98vw;width:1500px}.tn-cost-row input{max-width:100%;box-sizing:border-box}</style>
 <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px"><label class="fld"><span>رقم المناقصة</span><input class="inp" id="tnNo" value="${escapeHtml(t.no||'')}"></label><label class="fld"><span>اسم المشروع</span><input class="inp" id="tnName" value="${escapeHtml(t.name||'')}"></label><label class="fld"><span>العميل</span><select class="inp" id="tnClient"><option value="">— غير محدد —</option>${customers.map(p=>`<option value="${p.id}" ${String(p.id)===String(t.clientId)?'selected':''}>${escapeHtml(p.name)}</option>`).join('')}</select></label><label class="fld"><span>تاريخ التقديم</span><input class="inp" id="tnDate" type="date" value="${t.date||today()}"></label><label class="fld"><span>آخر موعد</span><input class="inp" id="tnDeadline" type="date" value="${t.deadline||''}"></label><label class="fld"><span>الحالة</span><select class="inp" id="tnStatus">${Object.keys(CON_TENDER_ST).map(k=>`<option value="${k}" ${t.status===k?'selected':''}>${CON_TENDER_ST[k]}</option>`).join('')}</select></label><label class="fld"><span>ملاحظات</span><input class="inp" id="tnNotes" value="${escapeHtml(t.notes||'')}"></label></div>
 <h3>بنود المناقصة وتفصيل التكلفة وربط الحسابات</h3><div class="muted" style="margin-bottom:8px">حدد حسابًا مستقلًا من شجرة الحسابات لكل نوع تكلفة. الحساب مطلوب عند إدخال قيمة تكلفة، ولا يتم إنشاء قيد بمجرد الاختيار.</div><div style="overflow:auto"><table><thead><tr><th>من شجرة البنود</th><th>البند الرئيسي</th><th>البند الفرعي</th><th>الوحدة</th><th>الكمية</th><th>سعر العرض للوحدة</th><th>الأعمال (كمية/سعر/حساب)</th><th>الخامات (كمية/سعر/حساب)</th><th>العمالة (كمية/سعر/حساب)</th><th>المعدات (كمية/سعر/حساب)</th><th>المصروفات (كمية/سعر/حساب)</th><th></th></tr></thead><tbody id="tnCostItems">${(t.items||[]).map(conTenderRow).join('')}</tbody></table></div>${typeof wTreeDL==='function'?wTreeDL():''}<div class="toolbar"><button type="button" onclick="document.querySelector('#tnCostItems').insertAdjacentHTML('beforeend',conTenderRow({},Date.now()))">+ بند فرعي</button></div>
 <div id="tnCostSummary" class="chip" style="display:block;margin-top:8px">التكلفة التقديرية = مجموع عناصر التكلفة، وقيمة العرض = الكمية × سعر العرض</div>`,()=>conTenderSave(t.id)?undefined:false); window._tnDraft=t;
}
function conTenderSave(id){
 const _act=(state.conTenders||[]).some(x=>x.id===id)?'edit':'add'; if(!can('conTenders',_act)){toast('لا تملك صلاحية الحفظ',true);return false;}
 const items=[...document.querySelectorAll('#tnCostItems tr')].map((tr,idx)=>{const costBreakdown={};['works','materials','labor','equipment','expenses'].forEach(k=>costBreakdown[k]={qty:+tr.querySelector('.tnc-'+k+'-q').value||0,price:+tr.querySelector('.tnc-'+k+'-p').value||0,accountId:tr.querySelector('.tnc-'+k+'-a')?.value||null}); const costTotal=Object.values(costBreakdown).reduce((a,x)=>a+x.qty*x.price,0);const prior=(window._tnDraft?.items||[])[idx]||{};return {costItemId:tr.dataset.costItem||null,budgetKey:prior.budgetKey||('B'+String(id)+'_'+(idx+1)),mainName:tr.querySelector('.tn-main').value.trim(),subName:tr.querySelector('.tn-sub').value.trim(),unit:tr.querySelector('.tn-unit').value.trim(),qty:+tr.querySelector('.tn-qty').value||0,price:+tr.querySelector('.tn-price').value||0,costBreakdown,costTotal};}).filter(x=>x.mainName||x.subName||x.qty);
 const d={id,no:document.querySelector('#tnNo').value.trim(),name:document.querySelector('#tnName').value.trim(),clientId:document.querySelector('#tnClient').value,date:document.querySelector('#tnDate').value,deadline:document.querySelector('#tnDeadline').value,status:document.querySelector('#tnStatus').value,notes:document.querySelector('#tnNotes').value.trim(),items};
 if(!d.name){toast('اسم المشروع مطلوب',true);return false;} if(!d.date||isNaN(new Date(d.date).getTime())){toast('تاريخ التقديم غير صحيح',true);return false;} if(d.deadline&&d.deadline<d.date){toast('آخر موعد قبل تاريخ التقديم',true);return false;} if(!items.length||items.some(x=>!x.mainName||!x.subName||!(x.qty>0)||!(x.price>=0)||Object.values(x.costBreakdown).some(c=>c.qty<0||c.price<0||((c.qty*c.price)>0&&!c.accountId)))){toast('أكمل بيانات البند، واختر حسابًا من شجرة الحسابات لكل نوع تكلفة له قيمة (أعمال/خامات/عمالة/معدات/مصروفات)',true);return false;}
 const old=(state.conTenders||[]).find(x=>x.id===id); if(old){d.serverId=old.serverId;d._srvUpdatedAt=old._srvUpdatedAt;d.projectId=old.projectId;d.contractId=old.contractId;} state.conTenders=state.conTenders||[];const i=state.conTenders.findIndex(x=>x.id===id);if(i>=0)state.conTenders[i]=d;else state.conTenders.push(d);saveState();igSyncPushBg('conTenders',d);toast('تم حفظ المناقصة وتفصيل تكلفتها');go('conTenders');return true;
}
function conTenderAward(id){
 const t=conTender(id);if(!t)return;
 if(!can('conContracts','add')||!can('conProjects','add')){toast('تحتاج صلاحية إضافة مشروع وإضافة عقد عميل',true);return;}
 if(t.status!=='won'||t.projectId){toast('يجب أن تكون المناقصة فائزة ولم يتم تحويلها من قبل',true);return;}
 if(!t.clientId){toast('حدد العميل أولًا قبل التحويل',true);return;}
 if(!(t.items||[]).length){toast('المناقصة بلا بنود',true);return;}
 const projectId='prj'+Date.now()+'_'+Math.random().toString(36).slice(2,7);
 const project={id:projectId,no:'PRJ-'+((state.conProjects||[]).length+1),name:t.name,sourceTenderId:t.id,tenderNo:t.no,clientId:t.clientId,status:'active',unit:'con',startDate:today(),estimatedCost:conTenderEstimated(t),bidValue:conTenderTotal(t),budgetItems:(t.items||[]).map((x,i)=>Object.assign({},x,{budgetKey:x.budgetKey||("B"+projectId+"_"+(i+1))})),createdAt:new Date().toISOString()};
 const c={id:'con'+Date.now(),no:'CT-'+((state.conContracts||[]).length+1),project:t.name,projectId,partyKind:'customer',partyId:t.clientId,contractType:'customer',status:'active',partyName:((state.customers||[]).find(x=>String(x.id)===String(t.clientId))||{}).name||'',workType:'',classification:'',date:today(),startDate:today(),terms:{paymentDays:0,advancePct:0,advanceAmount:0,notes:''},rates:{vat:0.14,wh:0.01,ret:0.05},items:t.items.map((it,i)=>({mainName:it.mainName,mainCode:'',subName:it.subName,subCode:it.budgetKey||('B'+projectId+'_'+String(i+1)),unit:it.unit,qty:it.qty,price:it.price,costBreakdown:it.costBreakdown,costTotal:it.costTotal})),tenderId:t.id,tenderNo:t.no,estimatedCost:conTenderEstimated(t),bidValue:conTenderTotal(t),projectBudget:(t.items||[]).map(x=>Object.assign({},x))};
 state.conProjects=state.conProjects||[];state.conContracts=state.conContracts||[];
 state.conProjects.push(project);state.conContracts.push(c);t.projectId=projectId;t.contractId=c.id;
 saveState();igSyncPushBg('conProjects',project);igSyncPushBg('conContracts',c);igSyncPushBg('conTenders',t);
 toast('تم إنشاء المشروع المستقل وربط المناقصة وعقد العميل به. اربط عقود مقاولي الباطن بالمشروع من شاشة العقود.');go('conProjects');
}

function conProjectsCalc(){
 const projects=state.conProjects||[],contracts=state.conContracts||[],certsAll=state.conCerts||[];
 const groups=new Map();
 projects.forEach(p=>{if(String((p&&p.unit)||"")==="wip")return;groups.set(String(p.id),{project:p,name:p.name||'(بدون اسم)',cust:[],sub:[]})});
 contracts.forEach(c=>{
   let key=c.projectId?String(c.projectId):'';
   if(!key){const match=projects.find(p=>String(p.name||'').trim()===String(c.project||'').trim());if(match){key=String(match.id);c.projectId=match.id;}}
   if(!key){key='legacy:'+String(c.project||'(بدون اسم)').trim();if(!groups.has(key))groups.set(key,{project:null,name:String(c.project||'(بدون اسم)'),cust:[],sub:[]});}
   if(!groups.has(key))groups.set(key,{project:null,name:String(c.project||'(بدون اسم)'),cust:[],sub:[]});
   const g=groups.get(key),approved=certsAll.filter(x=>x.contractId===c.id&&x.status==='approved');
   let works=0,net=0;approved.forEach(x=>{const m=conCertCalc(x,c);works+=m.curWorks;net+=m.net;});
   const total=conContractTotal(c);(c.partyKind==='customer'?g.cust:g.sub).push({c,total,works,net,pct:total?works/total:0,certs:approved.length});
 });
 return [...groups.values()].map(g=>{const sum=(a,f)=>a.reduce((t,x)=>t+x[f],0);return Object.assign(g,{custTotal:sum(g.cust,'total'),custWorks:sum(g.cust,'works'),custNet:sum(g.cust,'net'),subTotal:sum(g.sub,'total'),subWorks:sum(g.sub,'works'),subNet:sum(g.sub,'net')});});
}

function conProjectLinkedPurchaseCosts(p){
 const docs=(typeof igPurchaseDocs!=="undefined"&&igPurchaseDocs&&Array.isArray(igPurchaseDocs.invoices))?igPurchaseDocs.invoices:[];
 return conIntegrationEnabled("purchases")?docs.filter(d=>d.status==="posted"&&String(d.projectId||"")===String(p&&p.id||"")).map(d=>{
  const calc=igPcalc(d),lines=(calc.lines||[]).reduce((a,x)=>a+(Number(x.lineNet)||0),0);
  const charges=Number(calc.charges)||0;
  const items=calc.lines||[],allocated=items.filter(x=>x.budgetKey).reduce((a,x)=>a+(Number(x.lineNet)||0),0);
  return {id:d.id,docNo:d.docNo||d.invoice_no||"",date:d.date||d.doc_date||"",supplier:d.supplier||d.supplier_name||"",lines,charges,total:lines+charges,items,allocated,unallocated:Math.max(0,lines-allocated)};
 }):[];
}
function conProjectLinkedExpensePayments(p){
 const rows=Array.isArray(state.treasuryEntries)?state.treasuryEntries:[];
 return conIntegrationEnabled("payments")?rows.filter(e=>e&&e.direction==="out"&&e.entryKind==="gl"&&e.postedEntryId&&String(e.projectId||"")===String(p&&p.id||"")&&e.method!=="adjustment").map(e=>({
  id:e.id,no:e.no||"",date:e.date||"",amount:+e.amount||0,treasury:e.treasury||"",method:e.method||"",postedEntryId:e.postedEntryId,
  lines:(e.glLines||[]).map(x=>({accountId:x.accountId||"",accountCode:x.accountCode||"",accountName:x.accountName||"",desc:x.desc||"",amount:+x.amount||0,budgetKey:x.budgetKey||""}))
 })) :[];
}
/* تصنيف سطر سند الصرف من حساب التكلفة المحدد في إعداد البند. إذا لم يوجد تطابق وحيد، يبقى مصروفًا عامًا ولا نخمن نوع التكلفة. */
function conProjectExpenseLineCategory(p,line){
 const cats=["works","materials","labor","equipment","expenses"],key=String(line&&line.budgetKey||"");
 if(!key)return "expenses";
 const items=Array.isArray(p&&p.budgetItems)?p.budgetItems:[];
 const b=items.find((x,i)=>String(x.budgetKey||("B"+String(p.id)+"_"+(i+1)))===key);
 if(!b||!line||!line.accountId)return "expenses";
 const matches=cats.filter(k=>String(b.costBreakdown&&b.costBreakdown[k]&&b.costBreakdown[k].accountId||"")===String(line.accountId));
 return matches.length===1?matches[0]:"expenses";
}
function conProjectActualBreakdown(p){
 const keys=["works","materials","labor","equipment","expenses"],out={};keys.forEach(k=>out[k]=0);
 (p.actualCosts||[]).forEach(x=>{if(Object.prototype.hasOwnProperty.call(out,x.category))out[x.category]+=(+x.qty||0)*(+x.price||0);});
 conProjectLinkedPurchaseCosts(p).forEach(d=>{(d.items||[]).forEach(x=>{const k=["works","materials","labor","equipment","expenses"].includes(x.conCostCategory)?x.conCostCategory:"materials";out[k]+=(Number(x.lineNet)||0);});out.expenses+=d.charges;});
 conProjectLinkedInventoryCosts(p).forEach(d=>{out.materials+=d.amount;});
 conProjectLinkedExpensePayments(p).forEach(d=>{d.lines.forEach(x=>{const k=conProjectExpenseLineCategory(p,x);out[k]+=(Number(x.amount)||0);});});
 return out;
}
function conProjectActualTotal(p){return (p.actualCosts||[]).reduce((a,x)=>a+(+x.qty||0)*(+x.price||0),0)+conProjectLinkedPurchaseCosts(p).reduce((a,x)=>a+x.total,0)+conProjectLinkedInventoryCosts(p).reduce((a,x)=>a+x.amount,0)+conProjectLinkedExpensePayments(p).reduce((a,x)=>a+x.lines.reduce((u,l)=>u+l.amount,0),0);}
function conProjectBudgetVariance(p){
 const items=Array.isArray(p&&p.budgetItems)?p.budgetItems:[],manual=Array.isArray(p&&p.actualCosts)?p.actualCosts:[];
 const purchases=conProjectLinkedPurchaseCosts(p),expenses=conProjectLinkedExpensePayments(p),inventory=conProjectLinkedInventoryCosts(p);
 const keyOf=(b,i)=>String(b.budgetKey||("B"+String(p.id)+"_"+(i+1)));
 const budgetKeys=items.map(keyOf),duplicateBudgetKeys=budgetKeys.filter((k,i)=>budgetKeys.indexOf(k)!==i);
 const rows=items.map((b,i)=>{const key=keyOf(b,i),budget=Number(b.costTotal!=null?b.costTotal:conTenderItemCost(b))||0;
  const m=manual.filter(x=>x.budgetIndex!=null&&x.budgetIndex!==''&&Number(x.budgetIndex)===i).reduce((a,x)=>a+(Number(x.qty)||0)*(Number(x.price)||0),0);
  const pur=purchases.reduce((a,d)=>a+(d.items||[]).filter(x=>String(x.budgetKey||"")===key).reduce((u,x)=>u+(Number(x.lineNet)||0),0),0);
  const pay=expenses.reduce((a,d)=>a+d.lines.filter(x=>String(x.budgetKey||"")===key).reduce((u,x)=>u+(Number(x.amount)||0),0),0);
  const inv=inventory.filter(x=>String(x.budgetKey||"")===key).reduce((a,x)=>a+(Number(x.amount)||0),0);
  return {index:i,budgetKey:key,name:[b.mainName,b.subName].filter(Boolean).join(' / ')||('بند '+(i+1)),unit:b.unit||'',budget,actual:m+pur+pay+inv,manual:m,purchases:pur,expenses:pay,inventory:inv,variance:budget-m-pur-pay-inv};
 });
 const manualValue=x=>(Number(x.qty)||0)*(Number(x.price)||0);
 const manualTotal=manual.reduce((a,x)=>a+manualValue(x),0),manualAllocated=rows.reduce((a,x)=>a+x.manual,0);
 const manualUnallocated=manual.filter(x=>x.budgetIndex==null||!Number.isInteger(x.budgetIndex)||x.budgetIndex<0||x.budgetIndex>=items.length).reduce((a,x)=>a+manualValue(x),0);
 const purchaseTotal=purchases.reduce((a,x)=>a+(Number(x.total)||0),0),purchaseAllocated=rows.reduce((a,x)=>a+x.purchases,0),purchaseUnallocated=purchaseTotal-purchaseAllocated;
 const expenseTotal=expenses.reduce((a,x)=>a+x.lines.reduce((u,l)=>u+(Number(l.amount)||0),0),0),expenseAllocated=rows.reduce((a,x)=>a+x.expenses,0),expenseUnallocated=expenseTotal-expenseAllocated;
 const inventoryTotal=inventory.reduce((a,x)=>a+(Number(x.amount)||0),0),inventoryAllocated=rows.reduce((a,x)=>a+x.inventory,0),inventoryUnallocated=inventoryTotal-inventoryAllocated;
 const totalSources=manualTotal+purchaseTotal+expenseTotal+inventoryTotal,totalAllocated=manualAllocated+purchaseAllocated+expenseAllocated+inventoryAllocated;
 const unallocated=manualUnallocated+purchaseUnallocated+expenseUnallocated+inventoryUnallocated;
 // تدقيق مستقل لهوية المصادر: تكرار نفس المستند/الحركة، قيم سالبة/غير رقمية، أو توزيع أكبر من أصل المصدر.
 const sourceIssues=[],seen=new Map();
 const addSource=(kind,id,amount)=>{const k=kind+':'+String(id||'');if(!id)sourceIssues.push({kind,id:'',message:'مصدر بلا معرف ثابت؛ لا يمكن ضمان منع التكرار'});else if(seen.has(k))sourceIssues.push({kind,id,message:'تكرار نفس المصدر'});else seen.set(k,true);if(!Number.isFinite(Number(amount))||Number(amount)<0)sourceIssues.push({kind,id,message:'قيمة مصدر غير صالحة'});};
 manual.forEach((x)=>addSource('manual',x.id,manualValue(x)));
 purchases.forEach(x=>{addSource('purchase',x.id,x.total);const lineIds=(x.items||[]).map(z=>String(z.id||z.lineId||''));if(lineIds.some(v=>!v))sourceIssues.push({kind:'purchase',id:x.id,message:'يوجد سطر مشتريات بلا معرف ثابت'});if(new Set(lineIds).size!==lineIds.length)sourceIssues.push({kind:'purchase',id:x.id,message:'معرف سطر مشتريات مكرر داخل الفاتورة'});if((x.items||[]).some(z=>!Number.isFinite(Number(z.lineNet))||Number(z.lineNet)<0))sourceIssues.push({kind:'purchase',id:x.id,message:'قيمة سطر مشتريات غير صالحة'});});
 expenses.forEach(x=>{addSource('payment',x.id,x.amount);if((x.lines||[]).some(z=>!Number.isFinite(Number(z.amount))||Number(z.amount)<0))sourceIssues.push({kind:'payment',id:x.id,message:'قيمة سطر سند صرف غير صالحة'});});
 inventory.forEach(x=>addSource('inventory',x.sourceId||x.id,x.amount));
 duplicateBudgetKeys.forEach(k=>sourceIssues.push({kind:'budget',id:k,message:'مفتاح بند ميزانية مكرر؛ قد يدمج التوزيعات بين بندين'}));
 manual.forEach((x,i)=>{if(!Number.isFinite(Number(x.qty))||Number(x.qty)<0||!Number.isFinite(Number(x.price))||Number(x.price)<0)sourceIssues.push({kind:'manual',id:x.id||String(i),message:'كمية أو سعر تكلفة يدوية غير صالح'});});
 const sourceChecks=[
  {kind:'manual',total:manualTotal,allocated:manualAllocated,unallocated:manualUnallocated},
  {kind:'purchase',total:purchaseTotal,allocated:purchaseAllocated,unallocated:purchaseUnallocated},
  {kind:'expense',total:expenseTotal,allocated:expenseAllocated,unallocated:expenseUnallocated},
  {kind:'inventory',total:inventoryTotal,allocated:inventoryAllocated,unallocated:inventoryUnallocated}
 ];
 sourceChecks.forEach(x=>{if(x.allocated>x.total+0.01)sourceIssues.push({kind:x.kind,message:'الموزع أكبر من إجمالي المصدر'});if(x.unallocated< -0.01)sourceIssues.push({kind:x.kind,message:'توزيع زائد عن قيمة المصدر'});});
 // تداخل بند خامات مشتريات مع صرف مخازن يُعرض كتحذير مراجعة فقط؛ لا نستبعد أي تكلفة تلقائيًا لأنهما قد يكونان مصدرين مختلفين.
 const overlapWarnings=rows.filter(r=>r.purchases>0.01&&r.inventory>0.01).map(r=>({budgetKey:r.budgetKey,name:r.name,purchases:r.purchases,inventory:r.inventory,message:'يوجد شراء وصرف مخزن على نفس البند؛ تحقق من أن الشراء ليس هو نفس الخام المصروف'}));
 // مصالحة تفصيلية مستقلة: إجمالي فاتورة الشراء مقابل مجموع صافي سطورها ومصاريفها، وإجمالي سند الصرف مقابل مجموع سطوره.
 const purchaseLineDiff=purchases.reduce((sum,d)=>sum+(Number(d.total)||0)-((d.items||[]).reduce((a,x)=>a+(Number(x.lineNet)||0),0)+(Number(d.charges)||0)),0);
 const expenseLineDiff=expenses.reduce((sum,d)=>sum+(Number(d.amount)||0)-((d.lines||[]).reduce((a,x)=>a+(Number(x.amount)||0),0)),0);
 const reconciliationDiff=purchaseLineDiff+expenseLineDiff;
 return {rows,linkedTotal:rows.reduce((a,x)=>a+x.actual,0),manualTotal,manualAllocated,manualUnallocated,purchases:purchaseTotal,purchaseAllocated,purchaseUnallocated,expenses:expenseTotal,expenseAllocated,expenseUnallocated,inventory:inventoryTotal,inventoryAllocated,inventoryUnallocated,totalSources,totalAllocated,unallocated,reconciliationDiff,purchaseLineDiff,expenseLineDiff,sourceIssues,overlapWarnings,sourceChecks};
}
function conProjectCostRow(x={},p={}){
 const budget=p.budgetItems||[];
 return `<tr class="cp-cost-row">
 <td><input class="inp cp-date" type="date" value="${escapeAttr(x.date||today())}" style="min-width:125px"></td>
 <td><select class="inp cp-cat"><option value="works" ${x.category==="works"?"selected":""}>أعمال</option><option value="materials" ${x.category==="materials"?"selected":""}>خامات</option><option value="labor" ${x.category==="labor"?"selected":""}>عمالة</option><option value="equipment" ${x.category==="equipment"?"selected":""}>معدات</option><option value="expenses" ${x.category==="expenses"?"selected":""}>مصروفات</option></select></td>
 <td><input class="inp cp-desc" value="${escapeAttr(x.description||"")}" placeholder="وصف التكلفة" style="min-width:150px"></td>
 <td><select class="inp cp-budget"><option value="">— بدون ربط —</option>${budget.map((b,i)=>`<option value="${i}" ${String(x.budgetIndex)===String(i)?"selected":""}>${escapeHtml((b.mainName||"")+" / "+(b.subName||""))}</option>`).join("")}</select></td>
 <td><input class="inp cp-qty" type="number" min="0" step="any" value="${x.qty??1}" style="width:85px"></td>
 <td><input class="inp cp-unit" value="${escapeAttr(x.unit||"")}" placeholder="الوحدة" style="width:80px"></td>
 <td><input class="inp cp-price" type="number" min="0" step="any" value="${x.price??0}" style="width:105px"></td>
 <td><input class="inp cp-vendor" value="${escapeAttr(x.vendor||"")}" placeholder="المورد / المنفذ" style="min-width:120px"></td>
 <td><input class="inp cp-note" value="${escapeAttr(x.notes||"")}" placeholder="ملاحظات" style="min-width:120px"></td>
 <td><button type="button" class="btn ghost sm" onclick="this.closest('tr').remove()">حذف</button></td></tr>`;
}
function conProjectAddCostRow(){const p=window._conProjectDraft||{};const tb=document.querySelector('#cpCosts tbody');if(tb)tb.insertAdjacentHTML('beforeend',conProjectCostRow({},p));}
function conProjectForm(id){
 const p=(state.conProjects||[]).find(x=>String(x.id)===String(id));if(!p)return;
 if(!can('conProjects','edit')){toast('لا تملك صلاحية تعديل المشروع',true);return;}
 window._conProjectDraft=p;
 const actual=p.actualCosts||[];
 const actualTotal=conProjectActualTotal(p),budget=+p.estimatedCost||0,actualByCat=conProjectActualBreakdown(p);
 const catLabels={works:"أعمال",materials:"خامات",labor:"عمالة",equipment:"معدات",expenses:"مصروفات"};
 const catSummary=Object.keys(catLabels).map(k=>`<tr><td>${catLabels[k]}</td><td class="num">${fmt(actualByCat[k])}</td></tr>`).join("");
 openModal('بيانات المشروع والتكاليف الفعلية',`<style>#modalBackdrop .modal{max-width:98vw;width:1450px}</style>
 <div class="chip" style="display:block;margin-bottom:10px">المناقصة المصدر: ${escapeHtml(p.tenderNo||'—')} · قيمة العرض: ${fmt(p.bidValue||0)} · التكلفة التقديرية: ${fmt(budget)}</div>
 ${(()=>{const docs=conProjectLinkedPurchaseCosts(p);return `<div class="card" style="margin:10px 0;padding:10px"><h4>تكاليف المشتريات المرحلة المرتبطة بالمشروع</h4><div class="muted" style="margin-bottom:8px">تُحتسب فواتير المشتريات بعد ترحيلها فقط. اربط الفاتورة بالمشروع من شاشة فواتير المشتريات قبل الترحيل. لا يتم إنشاء قيد إضافي هنا.</div><div style="overflow:auto"><table><thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>المورد</th><th>قيمة الأصناف</th><th>مصاريف إضافية ونقل</th><th>الإجمالي المحتسب</th><th>غير موزع على بند</th></tr></thead><tbody>${docs.map(d=>`<tr><td>${escapeHtml(d.docNo)}</td><td>${escapeHtml(d.date)}</td><td>${escapeHtml(d.supplier)}</td><td class="num">${fmt(d.lines)}</td><td class="num">${fmt(d.charges)}</td><td class="num">${fmt(d.total)}</td><td class="num">${fmt((d.unallocated||0)+d.charges)}</td></tr>`).join('')||'<tr><td colspan="7">لا توجد فواتير مشتريات مرحلة مرتبطة بهذا المشروع</td></tr>'}</tbody><tfoot><tr><th colspan="5">إجمالي مشتريات المشروع المرحلة</th><th>${fmt(docs.reduce((a,d)=>a+d.total,0))}</th><th>${fmt(docs.reduce((a,d)=>a+(d.unallocated||0)+d.charges,0))}</th></tr></tfoot></table></div></div>`})()}
 ${(()=>{const docs=conProjectLinkedExpensePayments(p);return `<div class="card" style="margin:10px 0;padding:10px"><h4>سندات المصروفات المرحلة المرتبطة بالمشروع</h4><div class="muted" style="margin-bottom:8px">تظهر هنا سندات المدفوعات من نوع «تسويات / مصروف على حسابات» بعد ترحيلها فقط. سداد فواتير الموردين لا يُضاف هنا حتى لا تتكرر تكلفة المشتريات.</div><div style="overflow:auto"><table><thead><tr><th>رقم السند</th><th>التاريخ</th><th>الخزينة / البنك</th><th>الحسابات المصروفة</th><th>الإجمالي المحتسب</th><th>رقم القيد</th></tr></thead><tbody>${docs.map(d=>`<tr><td>${escapeHtml(String(d.no))}</td><td>${escapeHtml(d.date)}</td><td>${escapeHtml(d.treasury||'—')}</td><td>${d.lines.map(l=>escapeHtml((l.accountCode?l.accountCode+' — ':'')+l.accountName)+' ('+fmt(l.amount)+')').join('<br>')}</td><td class="num">${fmt(d.lines.reduce((a,l)=>a+l.amount,0))}</td><td>${escapeHtml(String(d.postedEntryId||''))}</td></tr>`).join('')||'<tr><td colspan="6">لا توجد سندات مصروفات مرحلة مرتبطة بهذا المشروع</td></tr>'}</tbody><tfoot><tr><th colspan="4">إجمالي سندات المصروفات المرحلة</th><th>${fmt(docs.reduce((a,d)=>a+d.lines.reduce((u,l)=>u+l.amount,0),0))}</th><th></th></tr></tfoot></table></div></div>`})()}
 <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px">
 <label class="fld"><span>رقم المشروع</span><input class="inp" id="cpNo" value="${escapeAttr(p.no||'')}"></label>
 <label class="fld"><span>اسم المشروع</span><input class="inp" id="cpName" value="${escapeAttr(p.name||'')}"></label>
 <label class="fld"><span>حالة المشروع</span><select class="inp" id="cpStatus"><option value="active" ${p.status==='active'?'selected':''}>جاري</option><option value="paused" ${p.status==='paused'?'selected':''}>متوقف</option><option value="completed" ${p.status==='completed'?'selected':''}>مكتمل</option><option value="cancelled" ${p.status==='cancelled'?'selected':''}>ملغي</option></select></label>
 <label class="fld"><span>تاريخ البداية</span><input class="inp" id="cpStart" type="date" value="${escapeAttr(p.startDate||'')}"></label>
 <label class="fld"><span>تاريخ النهاية المستهدف</span><input class="inp" id="cpEnd" type="date" value="${escapeAttr(p.targetEndDate||'')}"></label>
 </div>
 <h3 style="margin-top:14px">التكاليف الفعلية المسجلة للمشروع</h3>
 <div class="chip warn" style="display:block;margin-bottom:8px">التسجيل اليدوي هنا للمتابعة فقط ولا ينشئ قيدًا أو سند صرف. المصروفات المحاسبية تُربط من سند المدفوعات عند اختيار المشروع، ولا تُحتسب إلا بعد الترحيل.</div>
 <div style="overflow:auto"><table id="cpCosts"><thead><tr><th>التاريخ</th><th>نوع التكلفة</th><th>البيان</th><th>بند الميزانية</th><th>الكمية</th><th>الوحدة</th><th>سعر الوحدة</th><th>المورد / المنفذ</th><th>ملاحظات</th><th></th></tr></thead><tbody>${actual.map(x=>conProjectCostRow(x,p)).join('')}</tbody></table></div>
 <div class="toolbar"><button type="button" class="btn" onclick="conProjectAddCostRow()">+ إضافة تكلفة فعلية</button></div>
 <div class="chip" style="display:block;margin-top:8px">التكلفة الفعلية الحالية: <b>${fmt(actualTotal)}</b> · المتبقي من التقديري: <b>${fmt(budget-actualTotal)}</b></div>
 <h4 style="margin:12px 0 6px">تحليل التكلفة الفعلية حسب النوع</h4><div style="overflow:auto"><table><thead><tr><th>نوع التكلفة</th><th>الإجمالي</th></tr></thead><tbody>${catSummary}</tbody></table></div>
 <h4 style="margin:14px 0 6px">مقارنة الميزانية بالتكلفة الفعلية حسب البند</h4>
 ${(()=>{const v=conProjectBudgetVariance(p);return `<div class="muted" style="margin-bottom:8px">التكلفة الفعلية الموزعة على البنود هنا تشمل التكاليف اليدوية المرتبطة ببند الميزانية فقط. المشتريات والمصروفات المرحلة والتكاليف اليدوية غير المرتبطة تظهر منفصلة أدناه حتى لا ننسبها لبند غير محدد.</div><div style="overflow:auto"><table><thead><tr><th>البند الرئيسي / الفرعي</th><th>الوحدة</th><th>الميزانية التقديرية</th><th>فعلي مربوط يدويًا</th><th>المتبقي / الانحراف</th></tr></thead><tbody>${v.rows.map(r=>`<tr><td>${escapeHtml(r.name)}</td><td>${escapeHtml(r.unit)}</td><td class="num">${fmt(r.budget)}</td><td class="num">${fmt(r.actual)}</td><td style="color:${r.variance<0?'#b42318':'inherit'}">${fmt(r.variance)}</td></tr>`).join('')||'<tr><td colspan="5">لا توجد بنود ميزانية تفصيلية</td></tr>'}</tbody><tfoot><tr><th colspan="2">إجمالي البنود</th><th>${fmt(v.rows.reduce((a,r)=>a+r.budget,0))}</th><th>${fmt(v.linkedTotal)}</th><th>${fmt(v.rows.reduce((a,r)=>a+r.variance,0))}</th></tr></tfoot></table></div><h4 style="margin:12px 0 6px">تكاليف فعلية غير موزعة على بند فرعي</h4><div style="overflow:auto"><table><thead><tr><th>المصدر</th><th>القيمة</th></tr></thead><tbody><tr><td>تكاليف يدوية بدون ربط ببند</td><td class="num">${fmt(v.manualUnallocated)}</td></tr><tr><td>مشتريات مرحلة مرتبطة بالمشروع</td><td class="num">${fmt(v.purchases)}</td></tr><tr><td>مصروفات مرحلة مرتبطة بالمشروع</td><td class="num">${fmt(v.expenses)}</td></tr></tbody><tfoot><tr><th>الإجمالي غير الموزع</th><th>${fmt(v.unallocated)}</th></tr></tfoot></table></div>`})()}
 `,()=>conProjectSave(id)?undefined:false);
}
function conProjectSave(id){
 const old=(state.conProjects||[]).find(x=>String(x.id)===String(id));if(!old)return false;
 if(!can('conProjects','edit')){toast('لا تملك صلاحية تعديل المشروع',true);return false;}
 const actualCosts=[...document.querySelectorAll('#cpCosts tbody tr')].map(tr=>({date:tr.querySelector('.cp-date').value,category:tr.querySelector('.cp-cat').value,description:tr.querySelector('.cp-desc').value.trim(),budgetIndex:tr.querySelector('.cp-budget').value===''?null:+tr.querySelector('.cp-budget').value,qty:+tr.querySelector('.cp-qty').value||0,unit:tr.querySelector('.cp-unit').value.trim(),price:+tr.querySelector('.cp-price').value||0,vendor:tr.querySelector('.cp-vendor').value.trim(),notes:tr.querySelector('.cp-note').value.trim()}));
 const validCats=["works","materials","labor","equipment","expenses"];
 if(actualCosts.some(x=>!x.date||isNaN(new Date(x.date).getTime())||!validCats.includes(x.category)||!x.description||!x.unit||!(Number.isFinite(x.qty)&&x.qty>0)||!(Number.isFinite(x.price)&&x.price>=0)||(x.budgetIndex!==null&&(!Number.isInteger(x.budgetIndex)||x.budgetIndex<0||x.budgetIndex>=(old.budgetItems||[]).length)))){toast('راجع كل تكلفة: التاريخ والنوع والبيان والوحدة مطلوبون، والكمية أكبر من صفر والسعر غير سالب، وربط الميزانية يجب أن يكون صحيحًا',true);return false;}
 const no=document.querySelector('#cpNo').value.trim(),name=document.querySelector('#cpName').value.trim(),startDate=document.querySelector('#cpStart').value,targetEndDate=document.querySelector('#cpEnd').value;
 if(!no||!name){toast('رقم المشروع واسمه مطلوبان',true);return false;}
 if((state.conProjects||[]).some(x=>String(x.id)!==String(id)&&String(x.no||'').trim().toLowerCase()===no.toLowerCase())){toast('رقم المشروع مستخدم بالفعل',true);return false;}
 if((startDate&&isNaN(new Date(startDate).getTime()))||(targetEndDate&&isNaN(new Date(targetEndDate).getTime()))||(startDate&&targetEndDate&&targetEndDate<startDate)){toast('راجع تاريخ البداية والنهاية المستهدف',true);return false;}
 const next=Object.assign({},old,{no,name,status:document.querySelector('#cpStatus').value,unit:'con',startDate,targetEndDate,actualCosts,updatedAt:new Date().toISOString()});
 const i=state.conProjects.findIndex(x=>String(x.id)===String(id));state.conProjects[i]=next;saveState();igSyncPushBg('conProjects',next);toast('تم حفظ بيانات المشروع والتكاليف الفعلية');go('conProjects');return true;
}
function conPreReviewAudit(){
 const projects=Array.isArray(state.conProjects)?state.conProjects:[],contracts=Array.isArray(state.conContracts)?state.conContracts:[],certs=Array.isArray(state.conCerts)?state.conCerts:[];
 const issues=[];let checked=0;
 const add=(level,area,ref,detail)=>issues.push({level,area,ref,detail});
 const dup=(arr,key)=>{const m=new Map();arr.forEach(x=>{const k=String(key(x)||'').trim();if(k){if(!m.has(k))m.set(k,[]);m.get(k).push(x);}});return [...m.entries()].filter(([,v])=>v.length>1);};
 dup(projects,x=>x.id).forEach(([k])=>add('خطر','المشروعات',k,'معرّف مشروع مكرر داخل البيانات المحلية'));
 dup(contracts,x=>x.id).forEach(([k])=>add('خطر','العقود',k,'معرّف عقد مكرر داخل البيانات المحلية'));
 dup(certs,x=>x.id).forEach(([k])=>add('خطر','المستخلصات',k,'معرّف مستخلص مكرر داخل البيانات المحلية'));
 dup(projects,x=>x.no).forEach(([k])=>add('تنبيه','المشروعات',k,'رقم مشروع مكرر'));
 dup(contracts,x=>x.no).forEach(([k])=>add('تنبيه','العقود',k,'رقم عقد مكرر'));
 const projectIds=new Set(projects.map(x=>String(x.id))),contractIds=new Set(contracts.map(x=>String(x.id)));
 contracts.forEach(c=>{
  checked++;
  if(!c.projectId||!projectIds.has(String(c.projectId)))add('خطر','العقود',c.no||c.id,'العقد غير مربوط بمشروع موجود');
  if(!Array.isArray(c.items)||!c.items.length)add('تنبيه','العقود',c.no||c.id,'العقد لا يحتوي على بنود');
  const items=Array.isArray(c.items)?c.items:[];
  dup(items,x=>x.subCode).forEach(([k])=>add('خطر','بنود العقود',(c.no||c.id)+' / '+k,'كود بند فرعي مكرر داخل العقد'));
  items.forEach(it=>{const q=Number(it.qty),v=Number(it.price);if(!Number.isFinite(q)||q<0||!Number.isFinite(v)||v<0)add('خطر','بنود العقود',c.no||c.id,'كمية أو سعر غير صالح في بند '+String(it.subCode||it.subName||''));});
 });
 const byContract=new Map(contracts.map(c=>[String(c.id),c]));
 certs.forEach(x=>{
  checked++;
  const c=byContract.get(String(x.contractId));
  if(!c){add('خطر','المستخلصات',x.no||x.id,'المستخلص مرتبط بعقد غير موجود');return;}
  if(!['draft','approved'].includes(String(x.status)))add('تنبيه','المستخلصات',x.no||x.id,'حالة مستخلص غير معروفة: '+String(x.status||'فارغة'));
  if(!Array.isArray(x.lines)||!x.lines.length){add('خطر','المستخلصات',x.no||x.id,'لا توجد بنود للمستخلص');return;}
  x.lines.forEach(l=>{
   const it=(c.items||[]).find(z=>String(z.subCode)===String(l.subCode));
   if(!it){add('خطر','المستخلصات',x.no||x.id,'بند غير موجود بالعقد: '+String(l.subCode||''));return;}
   const q=Number(l.curQty),prev=Number(l.prevQty),assigned=Number(it.qty);
   if(!Number.isFinite(q)||q<0||!Number.isFinite(prev)||prev<0)add('خطر','المستخلصات',x.no||x.id,'كمية حالية/سابقة غير صالحة للبند '+String(l.subCode));
   else if(assigned>0&&prev+q>assigned+1e-9)add('خطر','المستخلصات',x.no||x.id,'إجمالي كمية البند يتجاوز الكمية المسندة: '+String(l.subCode));
  });
  const m=conCertCalc(x,c);
  if(!Number.isFinite(m.net)||m.net< -0.000001)add('خطر','المستخلصات',x.no||x.id,'صافي المستخلص غير صالح أو سالب');
  ['advance','retRelease','social','deduct','additions'].forEach(k=>{const v=Number(x[k]||0);if(!Number.isFinite(v)||v<0)add('خطر','المستخلصات',x.no||x.id,'قيمة سالبة أو غير رقمية في '+k);});
 });
 projects.forEach(p=>{
  checked++;
  try{const a=conProjectBudgetVariance(p);if(Number(a.unallocated||0)>0.01)add('تنبيه','توزيع التكلفة',p.no||p.name,'تكاليف غير موزعة: '+fmt(a.unallocated));if(Math.abs(Number(a.reconciliationDiff||0))>0.01)add('خطر','توزيع التكلفة',p.no||p.name,'فرق مطابقة مصادر التكلفة: '+fmt(a.reconciliationDiff));(a.sourceIssues||[]).forEach(z=>add('خطر','سلامة مصادر التكلفة',p.no||p.name,(z.message||'مشكلة مصدر')+' — '+(z.kind||'' )+' '+(z.id||'')));(a.overlapWarnings||[]).forEach(z=>add('تنبيه','احتمال ازدواج خامات',z.name,'مشتريات '+fmt(z.purchases)+' / صرف مخازن '+fmt(z.inventory)+' — يلزم مراجعة مصدر الخام'));}
  catch(e){add('خطر','توزيع التكلفة',p.no||p.name,'تعذر حساب مطابقة التكلفة: '+String(e&&e.message||e));}
 });
 contracts.forEach(c=>{const audit=conProjectSettlementAudit([c]);if(!audit.ok)add('خطر','التسويات',c.no||c.id,'بيانات تسوية غير سليمة: قيم/تواريخ/مراجع '+audit.invalid+'، مراجع مكررة '+audit.duplicates+'، تجاوز صافي '+audit.over);});
 if(!conIntegrationLoaded)add('تنبيه','تكامل الأنظمة','الإعدادات','إعدادات تكامل المقاولات لم يتم تحميلها/تأكيدها في هذه الجلسة');
 const integrations=['purchases','payments','inventory','sales','accounting'];
 const active=integrations.filter(k=>conIntegrationEnabled(k));
 const pendingInventory=Array.isArray(conInventoryLinks)?conInventoryLinks.filter(x=>x&&x.status==='pending').length:0;
 if(pendingInventory)add('تنبيه','تكامل المخازن','روابط معلقة',pendingInventory+' رابط صرف مخزني ما زال pending');
 const critical=issues.filter(x=>x.level==='خطر').length,warnings=issues.filter(x=>x.level==='تنبيه').length;
 const rows=issues.map(x=>`<tr><td><span class="chip ${x.level==='خطر'?'bad':'warn'}">${x.level}</span></td><td>${escapeHtml(x.area)}</td><td>${escapeHtml(x.ref)}</td><td>${escapeHtml(x.detail)}</td></tr>`).join('');
 openModal('فحص الجاهزية قبل المراجعة',`<div class="chip ${critical?'bad':warnings?'warn':'ok'}" style="display:block;margin-bottom:10px">${critical?'يوجد '+critical+' بند خطر يحتاج معالجة':warnings?'لا توجد أخطاء حرجة ظاهرة، لكن يوجد '+warnings+' تنبيه':'لم تظهر مخالفات في الفحوصات المحلية الحالية'}</div>
 <div class="fgrid"><div class="card"><b>مشروعات</b><div class="kpi">${projects.length}</div></div><div class="card"><b>عقود</b><div class="kpi">${contracts.length}</div></div><div class="card"><b>مستخلصات</b><div class="kpi">${certs.length}</div></div><div class="card"><b>فحوصات سجلات</b><div class="kpi">${checked}</div></div></div>
 <p class="muted">التكاملات المفعلة حاليًا حسب إعدادات المقاولات: ${active.length?active.map(k=>({purchases:'المشتريات',payments:'سندات الصرف',inventory:'المخازن',sales:'المبيعات',accounting:'الحسابات'}[k])).join('، '):'لا يوجد'}. هذا فحص لبيانات الواجهة المحملة فقط، ولا يثبت سلامة RLS أو قيود قاعدة البيانات أو التزامن بين الأجهزة.</p>
 <div class="tbl-wrap"><table style="min-width:850px"><thead><tr><th>الدرجة</th><th>الجزء</th><th>المرجع</th><th>الملاحظة</th></tr></thead><tbody>${rows||'<tr><td colspan="4">لا توجد ملاحظات محلية وفق الفحوصات الحالية</td></tr>'}</tbody></table></div>
 <div class="chip warn" style="display:block;margin-top:10px">بنود لا يمكن حسمها من ملف الواجهة: مراجعة مخطط Supabase الفعلي وسياسات RLS، قيود UNIQUE/منع التكرار المتزامن، اختبار فشل الشبكة والمزامنة، والتحقق من وجود سندات الخزينة من قاعدة البيانات على أكثر من جهاز.</div>
 <div class="toolbar no-print" style="margin-top:10px"><button class="btn" onclick="conFinanceReport()">فتح التقرير المالي</button><button class="btn" onclick="conExecutionProjectReport()">فتح تقرير التنفيذ</button></div>`);
}
function viewConProjects(){
 const P=conProjectsCalc(),pc=x=>(Math.round(x*1000)/10)+'%';
 const drafts=(state.conCerts||[]).filter(x=>x.status!=='approved').length;
 return `<h2>متابعة المشاريع</h2>${conLocalNote()}<div class="toolbar no-print"><button class="btn" onclick="conExecutionProjectReport()">تقرير التنفيذ الفعلي</button><button class="btn" onclick="conFinanceReport()">التقرير المالي ودورة المشروع</button><button class="btn primary" onclick="conPreReviewAudit()">فحص الجاهزية قبل المراجعة</button></div>
 <div class="chip" style="display:block;margin-bottom:8px">الأرقام من المستخلصات المعتمدة فقط (${drafts?drafts+' مستخلص مسودة غير محتسب':'لا مسودات'}). فرق الأعمال المعتمدة ليس ربحًا محاسبيًا.</div>
 <div class="card"><div style="overflow:auto"><table><thead><tr><th>رقم المشروع</th><th>المشروع</th><th>الحالة</th><th>التكلفة التقديرية</th><th>التكلفة الفعلية المسجلة</th><th>فرق التقديري والفعلي</th><th>قيمة العرض</th><th>عقود العميل</th><th>عقود الباطن</th><th>أعمال معتمدة (عميل)</th><th>أعمال معتمدة (باطن)</th><th>فرق الأعمال المعتمدة</th><th></th></tr></thead><tbody>
 ${P.map(x=>{const p=x.project,actual=p?conProjectActualTotal(p):0,budget=+(p?.estimatedCost||0);return `<tr><td>${escapeHtml(p?.no||'—')}</td><td>${escapeHtml(x.name)}</td><td>${p?({active:'جاري',paused:'متوقف',completed:'مكتمل',cancelled:'ملغي'}[p.status]||p.status||'—'):'عقد غير مربوط بمشروع'}</td><td class="num">${fmt(budget)}</td><td class="num">${fmt(actual)}</td><td class="num">${fmt(budget-actual)}</td><td class="num">${fmt(p?.bidValue||0)}</td><td>${x.cust.length}</td><td>${x.sub.length}</td><td class="num">${fmt(x.custWorks)}</td><td class="num">${fmt(x.subWorks)}</td><td class="num">${fmt(x.custWorks-x.subWorks)}</td><td>${p?`<button class="btn sm" onclick="conProjectForm('${p.id}')">تفاصيل وتكاليف</button> <button class="btn ghost sm" onclick="conProjectCloseout('${p.id}')">إقفال المشروع</button>`:'—'}</td></tr>`}).join('')||'<tr><td colspan="13">لا توجد مشاريع بعد — حوّل مناقصة فائزة</td></tr>'}
 </tbody></table></div></div>
 ${P.map(x=>`<div class="card" style="margin-top:10px"><h3>${escapeHtml(x.name)} — العقود والمستخلصات المعتمدة</h3><div style="overflow:auto"><table><thead><tr><th>العقد</th><th>الطرف</th><th>النوع</th><th>قيمة العقد</th><th>عدد المستخلصات</th><th>أعمال معتمدة</th><th>نسبة المستخلصات</th><th>المنفذ فعليًا</th><th>نسبة التنفيذ الفعلي</th><th>المتبقي للاعتماد</th></tr></thead><tbody>${x.cust.concat(x.sub).map(y=>{const ex=conExecutionSummary(y.c);return `<tr><td>${escapeHtml(y.c.no||'')}</td><td>${escapeHtml(conPartyName(y.c))}</td><td>${y.c.partyKind==='customer'?'عميل':'مقاول باطن'}</td><td class="num">${fmt(y.total)}</td><td>${y.certs}</td><td class="num">${fmt(y.works)}</td><td>${pc(y.pct)}</td><td class="num">${fmt(ex.value)}</td><td>${ex.pct.toFixed(1)}%</td><td class="num">${fmt(y.total-y.works)}</td></tr>`}).join('')||'<tr><td colspan="10">لا توجد عقود مرتبطة بعد</td></tr>'}</tbody></table></div></div>`).join('')}`;
}
let conCertContractId="";
function conCertFilter(id){ conCertContractId=id||""; if(currentPage==="conCerts"){ const c=document.getElementById("content"); c.innerHTML=viewConCerts(); bindConCerts(); } }
function viewConCerts(){
  const certs=(state.conCerts||[]).filter(x=>!conCertContractId||x.contractId===conCertContractId);
  return `<h2>مستخلصات المقاولين والعملاء</h2>
  ${conLocalNote()}
  <div class="toolbar no-print">
    <select id="cfContract" onchange="conCertFilter(this.value)"><option value="">كل العقود</option>${(state.conContracts||[]).map(c=>`<option value="${c.id}" ${c.id===conCertContractId?"selected":""}>${escapeHtml(c.no||"")} — ${escapeHtml(c.project)}</option>`).join("")}</select>
    <button class="btn primary" onclick="conCertForm()" ${state.conContracts.length?"":"disabled"}>+ مستخلص جديد</button>
    <button class="btn" onclick="conFinanceReport()">التقرير المالي ودورة المشروع</button>
  </div>
  <div class="card"><table><thead><tr><th>رقم المستخلص</th><th>العقد / المشروع</th><th>المقاول / العميل</th><th>النوع</th><th>التاريخ</th><th>الأعمال الحالية</th><th>صافي المستحق الحالي</th><th>المحصل / المسدد</th><th>المتبقي</th><th></th></tr></thead><tbody>
  ${certs.map(x=>{ const c=conContract(x.contractId)||{items:[],rates:{}}; const m=conCertCalc(x,c); const paid=conCertSettledTotal(x);
    return `<tr><td>${escapeHtml(x.no)}</td><td>${escapeHtml(c.project||"")}</td><td>${escapeHtml(conPartyName(c))}</td><td>${x.certType}</td><td>${x.date}</td><td class="num">${fmt(m.curWorks)}</td><td class="num">${fmt(m.net)}</td><td class="num">${fmt(paid)}</td><td class="num">${fmt(Math.max(0,m.net-paid))}</td>
    <td class="no-print">${x.status==="approved"?`<span class="chip ok">معتمد</span> <button class="btn ghost sm" onclick="conCertSetStatus('${x.id}','draft')">إلغاء الاعتماد</button> <button class="btn sm" onclick="conCertSettlementForm('${x.id}')">متابعة التحصيل / السداد</button>`:`<span class="chip warn">مسودة</span> <button class="btn sm primary" onclick="conCertSetStatus('${x.id}','approved')">اعتماد</button>`} <button class="btn ghost sm" onclick="conCertPrint('${x.id}')">🖨 طباعة</button></td></tr>`; }).join("")||'<tr><td colspan="10">لا توجد مستخلصات بعد</td></tr>'}
  </tbody></table></div>`;
}
function bindConCerts(){}
function conCertForm(){
  const contracts=state.conContracts||[];
  const cid=conCertContractId||contracts[0].id;
  openModal("مستخلص جديد",`
  <style>#modalBackdrop .modal{max-width:97vw;width:1280px}.ct-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:2px 0 8px}.ct-tabs button{height:30px;padding:0 14px;border-radius:8px;border:1px solid #e8d9b8;background:#fff;color:#0f2a52;font-weight:800;font-size:12.5px;cursor:pointer}.ct-tabs button.on{background:#0f2a52;color:#fff;border-color:#0f2a52;border-bottom:3px solid #d4a017}.ct-n{display:inline-grid;place-items:center;min-width:17px;height:17px;padding:0 4px;border-radius:999px;background:#d4a017;color:#0f2a52;font-size:10px;font-weight:900;margin-inline-start:5px;vertical-align:middle}.ct-n:empty{display:none}</style>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-bottom:8px">
    <label class="fld"><span>العقد</span><select class="inp" id="ctContract" onchange="conCertFormSwap()">${contracts.map(c=>`<option value="${c.id}" ${c.id===cid?"selected":""}>${escapeHtml(c.no||"")} — ${escapeHtml(c.project)}</option>`).join("")}</select></label>
    <label class="fld"><span>نوع المستخلص</span><select class="inp" id="ctType"><option>جاري</option><option>ختامي</option></select></label>
    <label class="fld"><span>التاريخ</span><input class="inp" id="ctDate" type="date" value="${today()}"></label>
    <label class="fld" style="grid-column:span 2"><span>الشرح</span><input class="inp" id="ctNote" placeholder="شرح المستخلص — يظهر في الطباعة"></label>
  </div>
  <div class="ct-tabs" role="tablist"><button type="button" role="tab" class="on" data-cttab="lines" onclick="conCertTab('lines')">البنود</button><button type="button" role="tab" data-cttab="ded" onclick="conCertTab('ded')">الاستقطاعات والإضافات<span class="ct-n" id="ctTabDedN"></span></button><button type="button" role="tab" data-cttab="tot" onclick="conCertTab('tot')">الإجماليات والملخص</button></div>
  <div id="ctPaneLines"><div id="ctLines"></div></div>
  <div id="ctPaneDed" style="display:none">
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px">
    <label class="fld"><span>دفعة مقدمة</span><input class="inp" id="ctAdv" type="number" step="any" min="0" value="0" oninput="conCertTotals()"></label>
    <label class="fld"><span>إفراج من تأمين الأعمال المحتجز</span><input class="inp" id="ctRetRelease" type="number" step="any" min="0" value="0" oninput="conCertTotals()"></label>
    <label class="fld"><span>تأمينات اجتماعية</span><input class="inp" id="ctSoc" type="number" step="any" min="0" value="0" oninput="conCertTotals()"></label>
    <label class="fld"><span>خصومات</span><input class="inp" id="ctDed" type="number" step="any" min="0" value="0" oninput="conCertTotals()"></label>
    <label class="fld"><span>إضافات</span><input class="inp" id="ctAdd" type="number" step="any" min="0" value="0" oninput="conCertTotals()"></label>
  </div>
    </div>
  <div id="ctPaneTot" style="display:none"><div id="ctTotals" class="card" style="margin-top:0"></div></div>

`,()=>{return conSaveCert()?undefined:false;});
  conCertLines(cid);
}
function conCertFormSwap(){ conCertLines(document.querySelector("#ctContract").value); }
function conCertTab(t){ try{ document.querySelectorAll('#modalBackdrop [data-cttab]').forEach(b=>b.classList.toggle('on',b.dataset.cttab===t)); const m={lines:'#ctPaneLines',ded:'#ctPaneDed',tot:'#ctPaneTot'}; Object.keys(m).forEach(k=>{ const el=document.querySelector(m[k]); if(el) el.style.display=(k===t?'':'none'); }); }catch(e){} }
function conCertLines(cid){
  const c=conContract(cid); const r=c.rates||{};
  const rows=(c.items||[]).map(it=>{ const prev=conPrevQty(cid,it.subCode,null); const pct=it.qty?prev/it.qty:0;
    return `<tr data-sub="${escapeHtml(it.subCode)}" data-assigned="${it.qty}" data-price="${it.price}" data-prev="${prev}">
    <td>${escapeHtml(it.mainName||"")}</td><td>${escapeHtml(it.mainCode||"")}</td><td>${escapeHtml(it.subName)}</td><td>${escapeHtml(it.subCode)}</td>
    <td>${it.unit}</td><td class="num">${fmt(it.qty)}</td><td class="num">${fmt(prev)}</td><td>${(pct*100).toFixed(2)}%</td>
    <td><input class="ctQty" type="number" step="any" value="0" oninput="conCertTotals()" style="width:90px"></td><td class="ctCurPct">0%</td>
    <td class="num">${fmt(it.price)}</td><td class="ctTotPct">${(pct*100).toFixed(2)}%</td><td class="ctTotQty">${fmt(prev)}</td>
    <td class="ctCurVal">0.00</td><td class="ctTotVal">${fmt(prev*it.price)}</td>
    <td><input class="ctNote" style="width:80px"></td></tr>`; }).join("");
  document.querySelector("#ctLines").innerHTML=`<div style="overflow-x:auto"><table style="font-size:11px;min-width:1180px"><thead><tr><th>البند الرئيسي</th><th>كوده</th><th>البند الفرعي</th><th>كوده</th><th>الوحدة</th><th>الكمية المسندة</th><th>الكمية السابقة</th><th>النسبة السابقة</th><th>الكمية الحالية</th><th>النسبة الحالية</th><th>السعر</th><th>إجمالي النسب</th><th>إجمالي الكميات</th><th>القيمة الحالية</th><th>القيمة الإجمالية</th><th>ملاحظات</th></tr></thead><tbody>${rows}</tbody></table></div>
  <div style="font-size:12px;color:var(--muted)">النسب المحسوبة: ض.ق.م ${conPctTxt(r.vat??0.14)}% — ض.أ.ت.ص ${conPctTxt(r.wh??0.01)}% — تأمين أعمال ${conPctTxt(r.ret??0.05)}% (تُعدَّل من شاشة العقد)</div>`;
  conCertTotals();
}
function conCertRead(){
  const c=conContract(document.querySelector("#ctContract").value); const r=c.rates||{};
  let lines=[],curWorks=0,totWorks=0;
  document.querySelectorAll("#ctLines tbody tr").forEach(tr=>{
    const assigned=+tr.dataset.assigned,price=+tr.dataset.price,prevQty=+tr.dataset.prev;
    const curQty=+tr.querySelector(".ctQty").value||0;
    const rec={subCode:tr.dataset.sub,prevQty,curQty,note:tr.querySelector(".ctNote").value.trim(),
      assigned,price,prevPct:assigned?prevQty/assigned:0,curPct:assigned?curQty/assigned:0,totPct:assigned?(prevQty+curQty)/assigned:0,totQty:prevQty+curQty,curVal:curQty*price,totVal:(prevQty+curQty)*price};
    lines.push(rec); curWorks+=rec.curVal; totWorks+=rec.totVal;
    tr.querySelector(".ctCurPct").textContent=(rec.curPct*100).toFixed(2)+"%";
    tr.querySelector(".ctTotPct").textContent=(rec.totPct*100).toFixed(2)+"%";
    tr.querySelector(".ctTotQty").textContent=fmt(rec.totQty);
    tr.querySelector(".ctCurVal").textContent=fmt(rec.curVal);
    tr.querySelector(".ctTotVal").textContent=fmt(rec.totVal);
  });
  const vat=curWorks*(r.vat??0.14),wh=curWorks*(r.wh??0.01),ret=curWorks*(r.ret??0.05);
  const adv=+document.querySelector("#ctAdv").value||0,retRelease=+document.querySelector("#ctRetRelease")?.value||0,soc=+document.querySelector("#ctSoc").value||0,ded=+document.querySelector("#ctDed").value||0,add=+document.querySelector("#ctAdd").value||0;
  const balances=conContractFinancialBalances(c);
  return {c,lines,curWorks,totWorks,prevWorks:totWorks-curWorks,vat,wh,ret,adv,retRelease,soc,ded,add,balances,net:curWorks+vat-wh-adv-ret-soc-ded+add+retRelease};
}
function conCertTotals(){
  const m=conCertRead();
  document.querySelector("#ctTotals").innerHTML=`<table style="font-size:12px"><tbody>
  <tr><td>الأعمال الحالية</td><td class="num">${fmt(m.curWorks)}</td><td>إجمالي الأعمال</td><td class="num">${fmt(m.totWorks)}</td></tr>
  <tr><td>ض.ق.م</td><td class="num">${fmt(m.vat)}</td><td>ض.أ.ت.ص</td><td class="num">${fmt(m.wh)}</td></tr>
  <tr><td>استرداد دفعة مقدمة حالي</td><td class="num">${fmt(m.adv)}</td><td>المتبقي من الدفعة المقدمة قبل المستخلص</td><td class="num">${fmt(m.balances.advanceRemaining)}</td></tr>
  <tr><td>تأمين أعمال محتجز حالي</td><td class="num">${fmt(m.ret)}</td><td>إفراج تأمين حالي</td><td class="num">${fmt(m.retRelease)}</td></tr>
  <tr><td>رصيد تأمين الأعمال المحتجز قبل المستخلص</td><td class="num">${fmt(m.balances.retentionHeld)}</td><td>إجمالي المفرج عنه سابقًا</td><td class="num">${fmt(m.balances.retentionReleased)}</td></tr>
  <tr><td>تأمينات اجتماعية</td><td class="num">${fmt(m.soc)}</td><td>خصومات / إضافات</td><td class="num">${fmt(m.ded)} / ${fmt(m.add)}</td></tr>
  <tr><td><strong>صافي المستحق الحالي</strong></td><td><strong>${fmt(m.net)}</strong></td><td>إجمالي السابق</td><td class="num">${fmt(m.prevWorks)}</td></tr>
  </tbody></table>`;
  try{ const _n=[m.adv,m.retRelease,m.soc,m.ded,m.add].filter(v=>+v>0).length; const _b=document.querySelector('#ctTabDedN'); if(_b) _b.textContent=_n?String(_n):''; }catch(e){}
}
function conSaveCert(){
  if(!can("conCerts","add")){ toast("لا تملك صلاحية إضافة مستخلص",true); return false; }
  const m=conCertRead();
  if(!m.lines.some(l=>l.curQty>0)){ toast("أدخل كمية حالية لبند واحد على الأقل",true); return false; }
   if(m.lines.some(l=>!Number.isFinite(l.curQty)||l.curQty<0)){ toast("الكمية الحالية يجب أن تكون رقمًا صحيحًا غير سالب",true); return false; }
   if([m.adv,m.retRelease,m.soc,m.ded,m.add].some(v=>!Number.isFinite(v)||v<0)){ toast("الدفعة المقدمة والإفراج والتأمينات والخصومات والإضافات يجب ألا تكون سالبة",true); return false; }
   if(m.adv>m.balances.advanceRemaining+1e-9){toast("استرداد الدفعة المقدمة يتجاوز الرصيد المتبقي بالعقد: "+fmt(m.balances.advanceRemaining),true);return false;}
   if(m.retRelease>m.balances.retentionHeld+m.ret+1e-9){toast("الإفراج يتجاوز رصيد تأمين الأعمال المحتجز بعد إضافة المستخلص الحالي: "+fmt(m.balances.retentionHeld+m.ret),true);return false;}
   if(!Number.isFinite(m.net)||m.net< -0.000001){ toast("صافي المستخلص لا يمكن أن يكون سالبًا؛ راجع الدفعة المقدمة والاستقطاعات",true); return false; }
   const over=m.lines.find(l=>l.assigned>0&&l.prevQty+l.curQty>l.assigned+1e-9);
  if(over){ const it=(m.c.items||[]).find(i=>i.subCode===over.subCode)||{}; toast("الكمية تتجاوز المسند للبند: "+(it.subName||over.subCode),true); return false; }
  const dt=document.querySelector("#ctDate").value;
  if(!dt||isNaN(new Date(dt).getTime())){ toast("تاريخ المستخلص غير صحيح",true); return false; }
  const no=(m.c.no||"CT")+"-"+((state.conCerts||[]).filter(x=>x.contractId===m.c.id).length+1);
  const _ctRec={id:"cert"+Date.now(),no,contractId:m.c.id,certType:document.querySelector("#ctType").value,note:(document.querySelector("#ctNote")?.value||"").trim(),date:document.querySelector("#ctDate").value,
    lines:m.lines.map(l=>({subCode:l.subCode,prevQty:l.prevQty,curQty:l.curQty,note:l.note})),advance:m.adv,retRelease:m.retRelease,social:m.soc,deduct:m.ded,additions:m.add,status:"draft"};
  state.conCerts.push(_ctRec);
  saveState(); igSyncPushBg("conCerts",_ctRec); toast("تم حفظ المستخلص "+no); go("conCerts"); return true;
}
function conCertSetStatus(id,st){
  const x=(state.conCerts||[]).find(c=>c.id===id); if(!x) return;
  const _act=st==="approved"?"post":"reverse";
  if(!can("conCerts",_act)){ toast(st==="approved"?"لا تملك صلاحية اعتماد المستخلصات":"لا تملك صلاحية فك الاعتماد",true); return; }
  const c=conContract(x.contractId);
  if(st==="approved"){
     // اعتماد المستخلصات بالتسلسل يحافظ على صحة الكميات السابقة المحفوظة وقت إنشاء كل مستخلص.
     const contractCerts=(state.conCerts||[]).filter(y=>String(y.contractId)===String(x.contractId));
     const currentIndex=contractCerts.findIndex(y=>String(y.id)===String(id));
     const earlierPending=currentIndex>0?contractCerts.slice(0,currentIndex).find(y=>y.status!=="approved"):null;
     if(earlierPending){toast("لا يمكن اعتماد هذا المستخلص قبل اعتماد المستخلص السابق رقم "+String(earlierPending.no||""),true);return;}
     // إعادة التحقق وقت الاعتماد: كل سطر يجب أن يطابق بندًا موجودًا، والكميات والأرقام سليمة.
     if(!c||!Array.isArray(x.lines)||!x.lines.length){toast("لا يمكن اعتماد المستخلص: العقد أو بنود المستخلص غير موجودة",true);return;}
     const lineCodes=(x.lines||[]).map(l=>String(l.subCode||''));
     if(new Set(lineCodes).size!==lineCodes.length){toast("لا يمكن الاعتماد: نفس البند مكرر داخل المستخلص",true);return;}
     const earlierApproved=contractCerts.slice(0,currentIndex).filter(y=>y.status==="approved");
     for(const l of x.lines){
      const it=(c.items||[]).find(i=>String(i.subCode)===String(l.subCode));
      if(!it){toast("لا يمكن الاعتماد: بند المستخلص غير موجود في العقد ("+String(l.subCode||"")+")",true);return;}
      const q=Number(l.curQty),prev=Number(l.prevQty),assigned=Number(it.qty),unitPrice=Number(it.price);
      if(!Number.isFinite(q)||q<0||!Number.isFinite(prev)||prev<0||!Number.isFinite(assigned)||assigned<=0||!Number.isFinite(unitPrice)||unitPrice<0){toast("لا يمكن الاعتماد: كمية مسندة أو سعر أو كمية مستخلص غير صحيحة في البند "+(it.subName||l.subCode),true);return;}
      const expectedPrev=conCertExpectedPrevQty(contractCerts,currentIndex,l.subCode);
      if(Math.abs(prev-expectedPrev)>0.000001){toast("لا يمكن الاعتماد: الكمية السابقة المسجلة لا تطابق مجموع المستخلصات المعتمدة السابقة للبند "+(it.subName||l.subCode)+". السابقة المسجلة: "+fmt(prev)+"، الصحيحة: "+fmt(expectedPrev),true);return;}
      if(assigned>0&&expectedPrev+q>assigned+1e-9){ toast("لا يمكن الاعتماد: الكمية المعتمدة ستتجاوز المسند للبند "+(it.subName||l.subCode),true); return; }
     }
     const certMath=conCertCalc(x,c);
     if(!Number.isFinite(certMath.net)||certMath.net< -0.000001){toast("لا يمكن اعتماد المستخلص: صافي المستحق غير صحيح أو سالب",true);return;}
     const balances=conContractFinancialBalances(c,x.id);
     if(!Number.isFinite(certMath.adv)||certMath.adv<0||certMath.adv>balances.advanceRemaining+1e-9){toast("لا يمكن الاعتماد: استرداد الدفعة المقدمة يتجاوز الرصيد المتبقي بالعقد ("+fmt(balances.advanceRemaining)+")",true);return;}
     if(!Number.isFinite(certMath.retRelease)||certMath.retRelease<0||certMath.retRelease>balances.retentionHeld+certMath.ret+1e-9){toast("لا يمكن الاعتماد: الإفراج عن التأمين يتجاوز الرصيد المحتجز بالعقد",true);return;}
  } else {
    // منع فك اعتماد مستخلص عليه مستخلصات لاحقة (مسودة أو معتمدة) لنفس العقد
    const idx=(state.conCerts||[]).filter(y=>y.contractId===x.contractId).findIndex(y=>y.id===id);
    const later=(state.conCerts||[]).filter(y=>y.contractId===x.contractId).slice(idx+1);
    if(later.length){ toast("لا يمكن فك الاعتماد: توجد مستخلصات لاحقة على نفس العقد — احذف اللاحق أولًا",true); return; }
  }
  x.status=st; saveState(); igSyncPushBg("conCerts",x); toast(st==="approved"?"تم اعتماد المستخلص":"أُعيد المستخلص مسودة"); go("conCerts");
}
function conCertCumulative(cert,contract,m){
  /* إجماليات تراكمية حتى هذا المستخلص: المعتمد السابق + المستخلص الحالي (بنفس معادلة الصافي) */
  const list=(state.conCerts||[]).filter(x=>String(x.contractId)===String(cert.contractId));
  const idx=list.findIndex(x=>String(x.id)===String(cert.id));
  const before=list.filter((x,i)=>i<idx&&x.status==="approved").map(x=>conCertCalc(x,contract));
  const sum=k=>before.reduce((s2,x)=>s2+(Number(x[k])||0),0);
  const works=sum("curWorks")+m.curWorks, vat=sum("vat")+m.vat, wh=sum("wh")+m.wh, ret=sum("ret")+m.ret,
        adv=sum("adv")+m.adv, soc=sum("soc")+m.soc, ded=sum("ded")+m.ded, add=sum("add")+m.add, retRel=sum("retRelease")+m.retRelease;
  const due=works+vat-wh-adv-ret-soc-ded+add+retRel;
  return {works,vat,wh,ret,adv,soc,ded,add,due,prevDue:due-m.net};
}
function conCertPrint(id){
  if(!can("conCerts","print")){ toast("لا تملك صلاحية طباعة المستخلصات",true); return; }
  const cert=(state.conCerts||[]).find(x=>x.id===id); const c=conContract(cert.contractId); const m=conCertCalc(cert,c); const r=c.rates||{}; const cum=conCertCumulative(cert,c,m);
  const head=[["المشروع",c.project],["تاريخ التعاقد",c.date],["رقم المستخلص",cert.no],["نوع المستخلص",cert.certType],["المقاول / العميل",conPartyName(c)],["نوع العمل",c.workType||"—"],["التصنيف",c.classification||"—"],["تاريخ المستخلص",cert.date],["الشرح",cert.note||"—"],["",""]];
  const rows=m.lines.map(l=>{ const it=(c.items||[]).find(i=>i.subCode===l.subCode)||{};
    return `<tr><td>${escapeHtml(it.mainName||"")}</td><td>${escapeHtml(it.mainCode||"")}</td><td>${escapeHtml(it.subName||"")}</td><td>${escapeHtml(it.subCode)}</td>
    <td class="num">${fmt(l.assigned)}</td><td class="num">${fmt(l.prevQty)}</td><td>${(l.prevPct*100).toFixed(2)}%</td><td class="num">${fmt(l.curQty)}</td><td>${(l.curPct*100).toFixed(2)}%</td>
    <td>${it.unit||""}</td><td class="num">${fmt(l.price)}</td><td>${(l.totPct*100).toFixed(2)}%</td><td class="num">${fmt(l.totQty)}</td><td class="num">${fmt(l.curVal)}</td><td class="num">${fmt(l.totVal)}</td><td>${escapeHtml(l.note||"")}</td></tr>`; }).join("");
  const pct=x=>(x*100).toFixed(0)+"%";
  /* بلوك الإجماليات زي النموذج: يمين = الحالي، شمال = التراكمي */
  const curRows=[["الاعمال الحاليه",m.curWorks],["ضريبة قيمه مضافه "+pct(r.vat??0.14),m.vat],["ض.أ.ت.ص "+pct(r.wh??0.01),-m.wh],["الدفعه المقدمه",-m.adv],["تأمين الاعمال "+pct(r.ret??0.05),-m.ret],["التأمينات الاجتماعيه",-m.soc],["خصومات",-m.ded],["اضافات",m.add],["صافي المستحق الحالي",m.net]];
  const totRows=[["الاعمال الاجماليه",cum.works],["اجمالي ضريبة قيمه مضافه",cum.vat],["اجمالي ض.أ.ت.ص",-cum.wh],["اجمالي الدفعه المقدمه",-cum.adv],["اجمالي تأمين الاعمال",-cum.ret],["اجمالي التأمينات الاجتماعيه",-cum.soc],["اجمالي خصومات",-cum.ded],["اجمالي اضافات",cum.add],["اجمالي المستحق للمقاول",cum.due],["اجمالي السابق للمقاول",cum.prevDue]];
  /* جدولان جنب بعض: يمين = الحالي، شمال = التراكمي (نفس ترتيب النموذج) */
  const totTbl=(rows,boldIdx)=>`<table class="headTbl" style="width:100%;font-size:10px"><tbody>${rows.map((r,i)=>`<tr><th style="width:1%;white-space:nowrap;text-align:right">${r[0]}</th><td style="text-align:right;padding-right:12px${i===boldIdx?";font-weight:900":""}">${fmt(r[1])}</td></tr>`).join("")}</tbody></table>`;
  const totTrs=`<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;align-items:start;margin-top:8px">${totTbl(curRows,curRows.length-1)}${totTbl(totRows,totRows.length-2)}</div>`;
  igPreviewPdf(`<body data-pdf-flow="1" data-pdf-compact="1" data-report-title="مستخلص ${cert.certType} رقم ${escapeHtml(cert.no)} — ${cert.status==="approved"?"معتمد":"مسودة"}" data-signs="المقاول|مدير المكتب الفني بالموقع|مدير المشروع|مهندس المكتب الفني بالموقع|مدير التنفيذ|مدير المكتب الفني بالإدارة|ادارة الحسابات|ادارة المراجعه|مدير عام المشروعات"><div>
    <div class="reportHeader"><div class="coName">${escapeHtml((window.coBrandName&&window.coBrandName())||"اسم الشركة")}</div><div class="docTitle">مستخلص ${cert.certType} رقم ${escapeHtml(cert.no)} — ${cert.status==="approved"?"معتمد":"مسودة"}</div></div>
    <table class="headTbl" style="margin-bottom:6px"><tbody>${(()=>{const rr=[];for(let i=0;i<head.length;i+=2){const a=head[i],b=head[i+1]||["",""];rr.push(`<tr><th style="width:14%">${a[0]}</th><td style="width:36%">${escapeHtml(String(a[1]||""))}</td><th style="width:14%">${b[0]}</th><td>${escapeHtml(String(b[1]||""))}</td></tr>`);}return rr.join("");})()}</tbody></table>
    <table data-ruled="1" style="font-size:10px"><thead><tr><th>البند</th><th>كود</th><th>البند الفرعي</th><th>كود</th><th>مسند</th><th>سابق</th><th>% سابق</th><th>حالي</th><th>% حالي</th><th>الوحدة</th><th>السعر</th><th>% إجمالي</th><th>كمية إجمالية</th><th>قيمة حالية</th><th>قيمة إجمالية</th><th>ملاحظات</th></tr></thead>
    <tbody>${rows}<tr><td colspan="13"><strong>الإجماليات</strong></td><td><strong>${fmt(m.curWorks)}</strong></td><td><strong>${fmt(m.totWorks)}</strong></td><td></td></tr></tbody></table>
    ${totTrs}
  </div>`,{filename:"مستخلص-"+cert.no+".pdf",info:`مستخلص ${cert.no} — ${c.project}`});
}
/* ============ الموارد البشرية: شؤون موظفين + أجور ورواتب (نسخة مبدئية) ============ */
/* ============ مزامنة الموارد البشرية والمقاولات مع السيرفر ============
   الجداول: ERP-CONSOLIDATED-MIGRATION-0087.sql
   فشل مغلق: لو الجدول غير مثبّت تبقى البيانات محلية ومعلّمة «غير متزامنة» */
const IG_SYNC_TABLES={hrEmployees:"hr_employees",hrMoves:"hr_moves",hrAdvances:"hr_advances",hrPayPeriods:"hr_pay_periods",hrPayrollRuns:"hr_payroll_runs",conContracts:"con_contracts",conCerts:"con_certs",conTenders:"con_tenders",conProjects:"con_projects"};
let hrSyncErr="",conSyncErr="",hrSynced=false,conSynced=false,hrLoading=false,conLoading=false;
function igSyncMiss(m){ return /relation|does not exist|schema cache|42P01|PGRST205|permission denied|42501/i.test(String(m||"")); }
function igSyncKindOf(key){ return key.slice(0,2)==="hr"?"hr":"con"; }
/* ===== مخزن محلي للسجلات غير المرفوعة (HR + المقاولات) =====
   saveState() ما بيكتبش مفاتيح الموارد البشرية والمقاولات في localStorage، فأي سجل فشل رفعه للسيرفر كان بيضيع عند Refresh/إغلاق التبويب.
   هنا كل سجل بيتحط في مخزن مستقل (مفتاح لكل شركة) قبل محاولة الرفع، وبيتشال بس بعد ما السيرفر يؤكد الحفظ.
   المخزن بيتعامل بالـid صراحةً (مش بيتحسب من state) عشان resetAll/importData اللي بيستبدلوا state ما يمسحوش سجلات لسه مترفعتش. */
const HR_PENDING_KEY=STORAGE_KEY+"_hr_pending";
function hrPendRead(){ try{ const o=JSON.parse(localStorage.getItem(HR_PENDING_KEY)||"{}"); return (o&&typeof o==="object")?o:{}; }catch(e){ return {}; } }
function hrPendWrite(o){
  try{ let n=0; Object.keys(o).forEach(k=>{ n+=Object.keys(o[k]||{}).length; });
    if(n) localStorage.setItem(HR_PENDING_KEY,JSON.stringify(o)); else localStorage.removeItem(HR_PENDING_KEY);
    return true;
  }catch(e){
    if(!window.__hrPendWarned){ window.__hrPendWarned=1; toast("تعذّر حفظ نسخة محلية احتياطية للسجل غير المرفوع (مساحة المتصفح ممتلئة؟) — لا تغلق الصفحة قبل نجاح المزامنة",true); }
    return false; }
}
function hrPendUid(){ try{ return currentUser&&currentUser.no!=null?String(currentUser.no):""; }catch(e){ return ""; } }
function hrPendPut(key,rec){ if(!rec||!rec.id) return; const o=hrPendRead(); (o[key]=o[key]||{})[rec.id]=Object.assign({},rec,{_dirty:true,_pendBy:hrPendUid()}); hrPendWrite(o); }
function hrPendDrop(key,id){ if(id==null) return; const o=hrPendRead(); if(o[key]&&o[key][id]){ delete o[key][id]; if(!Object.keys(o[key]).length) delete o[key]; hrPendWrite(o); } }
/* محاولة أخيرة لرفع السجلات المعلّقة بتاعة المستخدم الحالي (قبل الخروج) — بترجّع عدد اللي لسه معلّق */
async function hrPendFlush(){
  const o=hrPendRead(), me=hrPendUid();
  for(const key of Object.keys(o)){
    for(const id of Object.keys(o[key]||{})){
      const rec=o[key][id]; if(!rec||(rec._pendBy&&me&&rec._pendBy!==me)) continue;
      const live=(state[key]||[]).find(x=>x&&x.id===id)||rec;
      try{ if(IG_SYNC_TABLES[key]) await igSyncPush(key,live); else if(typeof hrCatDef==="function"&&hrCatDef(key)) await hrCatPush(key,live); }catch(e){ /* يفضل معلّق */ }
    }
  }
  return hrPendCount("");
}
/* إعادة محاولة تلقائية لرفع السجلات المعلّقة:
   1) عند تسجيل الدخول/تحميل الصفحة (بعد ثانيتين من استقرار الجلسة)
   2) كل دقيقتين لو فيه سجلات معلّقة ولسه فيه مستخدم مسجّل
   3) عند عودة الاتصال بالإنترنت */
if(!window.__hrAutoFlushInited){
  window.__hrAutoFlushInited=true;
  let _hrFlushBusy=false;
  async function _hrAutoFlush(){
    if(_hrFlushBusy) return;
    if(typeof currentUser==='undefined'||!currentUser) return;
    const n=hrPendCount(""); if(!n) return;
    if(typeof navigator!=='undefined'&&navigator.onLine===false) return;
    _hrFlushBusy=true;
    try{ await hrPendFlush(); }catch(_){ }
    finally{ _hrFlushBusy=false; }
  }
  /* محاولة أولى بعد تحميل الصفحة */
  setTimeout(_hrAutoFlush,2500);
  /* كل دقيقتين */
  setInterval(_hrAutoFlush,120000);
  /* عند عودة الاتصال */
  try{ window.addEventListener('online',()=>{ setTimeout(_hrAutoFlush,500); }); }catch(_){}
  /* عند الرجوع للتبويب بعد ما كان في الخلفية */
  try{ document.addEventListener('visibilitychange',()=>{ if(!document.hidden) setTimeout(_hrAutoFlush,300); }); }catch(_){}
  window.hrAutoFlushNow=_hrAutoFlush;
}
async function hrPendWipe(){
  const n=hrPendCount("hr"); if(!n) return;
  if(!await askConfirm("مسح "+n+" سجل غير مرفوع من هذا الجهاز نهائيًا؟ لن يمكن استرجاعها ولن تصل للسيرفر أبدًا.",{danger:true,ok:"مسح نهائي"})) return;
  const o=hrPendRead();
  Object.keys(o).forEach(k=>{ if(k.slice(0,2)==="hr"){ delete o[k]; state[k]=(state[k]||[]).filter(x=>x&&x.serverId); state[k].forEach(x=>{ delete x._dirty; }); } });
  hrPendWrite(o); saveState(); hrSynced=false; hrSyncErr="";
  toast("تم مسح السجلات غير المرفوعة من الجهاز");
  try{ igSyncEnsure("hr"); }catch(_){ } try{ go(currentPage); }catch(_){ }
}
function hrPendCount(prefix){ const o=hrPendRead(); let n=0; Object.keys(o).forEach(k=>{ if(!prefix||k.slice(0,prefix.length)===prefix) n+=Object.keys(o[k]||{}).length; }); return n; }
/* دمج السجلات المعلّقة في state (عند التحميل وقبل كل مزامنة): النسخة المعلّقة أحدث من أي نسخة جاية من السيرفر، لكن نسخة الذاكرة غير المرفوعة هي الأحدث فنسيبها */
function hrPendMerge(){
  try{
    const o=hrPendRead(); const okKeys=new Set(Object.keys(IG_SYNC_TABLES).concat(typeof HR_CATALOGS!=="undefined"?HR_CATALOGS.map(d=>d.key):[]));
    Object.keys(o).forEach(k=>{ if(!okKeys.has(k)) return;
      const a=state[k]=state[k]||[];
      Object.keys(o[k]||{}).forEach(id=>{ const rec=o[k][id]; if(!rec||!rec.id) return;
        /* gz73: سجل معلّق لمستخدم تاني على نفس الجهاز: بيتدمج ويبان معلّم «من مستخدم آخر» بدل ما يختفي، ولكن ما يترفعش باسم المستخدم الحالي */
        { const me=hrPendUid(); if(rec._pendBy&&me&&rec._pendBy!==me) rec._pendOther=true; else delete rec._pendOther; }
        const i=a.findIndex(x=>x&&x.id===rec.id);
        if(i<0) a.push(rec);
        else if(!(a[i]._dirty||!a[i].serverId)) a[i]=rec; });
    });
  }catch(e){ console.warn("hr pending merge failed",e); }
}
/* ===== حماية من الكتابة فوق تعديل مستخدم آخر (optimistic concurrency) =====
   كل سجل بيتحمّل ومعاه _srvUpdatedAt (آخر updated_at شافه من السيرفر). التعديل بيتنفّذ بشرط إن السيرفر لسه على نفس النسخة؛
   لو اتغيّر بين كده بنرفض بدل ما نكتب فوقه، ونحمّل نسخة السيرفر ونبلّغ المستخدم. */
function igConflictErr(row){ const e=new Error("IG_CONFLICT"); e.igConflict=true; e.srvRow=row; return e; }
async function igGuardedUpdate(t,key,rec,body){
  let q=sb.from(t).update(body).eq("id",rec.serverId);
  if(rec._srvUpdatedAt) q=q.eq("updated_at",rec._srvUpdatedAt);
  const u=await q.select();
  if(u.error) throw igSrvErr(u.error);
  if((u.data||[]).length){ delete rec._dirty; if(u.data[0].updated_at) rec._srvUpdatedAt=u.data[0].updated_at; hrPendDrop(key,rec.id); return true; }
  if(!rec._srvUpdatedAt) return false;      /* مفيش نسخة أساس (سجل قديم): السلوك القديم */
  const cur=await sb.from(t).select("*").eq("id",rec.serverId).limit(1);
  if(cur.error) throw new Error(cur.error.message);
  const row=(cur.data||[])[0];
  if(!row) return false;                    /* اتحذف من السيرفر: نكمل بإعادة الإنشاء زي زمان */
  if(String(row.updated_at)!==String(rec._srvUpdatedAt)) throw igConflictErr(row);
  throw new Error("السيرفر رفض التعديل (غالبًا سياسة الأمان RLS تمنع التعديل)");
}
function igApplyConflict(key,rec,row){
  const id=rec.id; Object.keys(rec).forEach(k=>{ delete rec[k]; });
  Object.assign(rec,row.data||{},{serverId:row.id,_srvUpdatedAt:row.updated_at}); hrPendDrop(key,id);
}
const IG_CONFLICT_MSG="السجل اتعدّل من مستخدم آخر قبل حفظك — اتحمّلت نسخة السيرفر وتعديلك ما اتحفظش. راجع البيانات وأعد التعديل";
/* ===== عدّاد كود الموظف من السيرفر (ذرّي — مفيش اتنين ياخدوا نفس الرقم) =====
   RPC: hr_next_emp_code (ملف ERP-HR-PHASE1-0088.sql). لو مش مثبّت أو مفيش نت: بنكمّل بالاقتراح المحلي hrNextEmpCode، والفهرس الفريد على السيرفر هو خط الدفاع الأخير */
async function hrSrvNextCode(){
  try{ if(!CUR_CO||CUR_CO==="*") return null; const r=await sb.rpc("hr_next_emp_code",{p_company:CUR_CO}); if(r.error||r.data==null||r.data==="") return null; return String(r.data); }catch(e){ return null; }
}
async function hrEmpCodeFromServer(initial){
  const c=await hrSrvNextCode(); if(!c) return;
  const el=document.querySelector("#heCode"); if(el&&el.value===initial&&!el.dataset.touched){ el.value=c; el.dataset.srv="1"; }
}
/* رسالة مفهومة لخطأ الفهرس الفريد (تكرار على السيرفر) */
function igSrvErr(err){
  const raw=String((err&&err.message)||""), code=String((err&&err.code)||"");
  const e=new Error(raw);
  if(code==="23505"||/duplicate key|unique constraint/i.test(raw)){
    if(/hr_employees_code_uq/.test(raw)){ e.igDup="code"; e.message="رقم الموظف مستخدم لموظف آخر على السيرفر"; }
    else if(/hr_employees_natid_uq/.test(raw)){ e.igDup="natid"; e.message="الرقم القومي مسجّل لموظف آخر على السيرفر"; }
    else if(/hr_employees_insno_uq/.test(raw)){ e.igDup="insno"; e.message="رقم التأمين الاجتماعي مسجّل لموظف آخر على السيرفر"; }
    else if(/hr_catalogs_kind_no_uq/.test(raw)){ e.igDup="catNo"; e.message="رقم الدليل مستخدم لسجل آخر على السيرفر"; }
  }
  return e;
}
async function igSyncPush(key,rec){
  const t=IG_SYNC_TABLES[key]; if(!t||!rec) return null;
  const body={data:Object.assign({},rec),updated_at:new Date().toISOString()};
  delete body.data.serverId;
  Object.keys(body.data).forEach(k=>{ if(k.charAt(0)==="_") delete body.data[k]; });   /* حقول مؤقتة للعميل (_opKey/_dirty/...) ما تروحش للسيرفر */
  if(rec.serverId){
    /* سجل متزامن قبل كده: UPDATE مباشر (سياسة التعديل بس) بشرط ما حدش عدّله قبلنا. الـ upsert كان بيعدّي على سياسة الإضافة كمان فكان بيرفض المعتمِد/المُقفِل اللي معاه صلاحية تعديل بدون إضافة */
    if(await igGuardedUpdate(t,key,rec,body)) return rec.serverId;
    body.id=rec.serverId;
  }
  let r=await sb.from(t).upsert(body).select();
  if(r.error){
    const ge=igSrvErr(r.error);
    /* موظف جديد اتحجز كوده من مستخدم تاني في نفس اللحظة: ناخد رقم جديد من العدّاد ونعيد المحاولة مرة واحدة */
    if(key==="hrEmployees"&&ge.igDup==="code"&&!rec.serverId){
      const nc=await hrSrvNextCode();
      if(nc){ const old=rec.code; rec.code=nc; body.data.code=nc; r=await sb.from(t).upsert(body).select();
        if(!r.error){ try{ toast("رقم الموظف "+old+" كان اتحجز من مستخدم آخر — اتغيّر تلقائيًا إلى "+nc); }catch(_){ } }
        else throw igSrvErr(r.error); }
      else throw ge;
    } else throw ge;
  }
  const row=(r.data||[])[0]; if(row&&row.id){ rec.serverId=row.id; if(row.updated_at) rec._srvUpdatedAt=row.updated_at; }
  delete rec._dirty; hrPendDrop(key,rec.id);
  return rec.serverId||null;
}
/* إعادة قراءة سجل من السيرفر ودمجه محليًا (من غير ما نكتب فوقه) — للسجلات اللي السيرفر بيعدّل فيها بنفسه (الصرف/الترحيل) */
async function igSyncRefresh(key,rec){
  const t=IG_SYNC_TABLES[key]; if(!t||!rec||!rec.serverId) return false;
  const r=await sb.from(t).select("*").eq("id",rec.serverId).limit(1);
  if(r.error) throw new Error(r.error.message);
  const row=(r.data||[])[0]; if(!row) return false;
  Object.assign(rec,row.data||{},{serverId:row.id,_srvUpdatedAt:row.updated_at||null}); delete rec._dirty; hrPendDrop(key,rec.id); return true;
}
function igSyncPushBg(key,rec){
  if(!rec) return;
  rec._dirty=true; hrPendPut(key,rec);   /* نسخة محلية دايمة قبل ما نحاول الرفع */
  igSyncPush(key,rec).then(()=>{ delete rec._syncErr; delete rec._syncErrAt; saveState(); }).catch(e=>{
    if(e&&e.igConflict){ igApplyConflict(key,rec,e.srvRow); saveState(); toast(IG_CONFLICT_MSG,true); try{ go(currentPage); }catch(_){ } return; }
    rec._dirty=true; rec._syncErr=String((e&&e.message)||e); rec._syncErrAt=new Date().toISOString(); hrPendPut(key,rec); saveState();
    if(igSyncKindOf(key)==="hr") hrSyncErr=hrSyncErr||IG_SYNC_TABLES[key]; else conSyncErr=conSyncErr||IG_SYNC_TABLES[key];
    toast("تعذّر رفع السجل للسيرفر — محفوظ مؤقتًا على هذا الجهاز وسيُعاد رفعه تلقائيًا عند فتح الشاشة. لا تمسح بيانات المتصفح قبل نجاح المزامنة: "+((e&&e.message)||e),true);
  });
}
async function igSyncLoad(kind){
  hrPendMerge();   /* السجلات المعلّقة من جلسة سابقة (أو اللي ضاعت من state بعد استيراد/إعادة تعيين) ترجع قبل المزامنة */
  const keys=Object.keys(IG_SYNC_TABLES).filter(k=>igSyncKindOf(k)===kind);
  let nConf=0;
  const setErr=t=>{ if(kind==="hr") hrSyncErr=t; else conSyncErr=t; };
  try{
    for(const key of keys){
      const r=await sb.from(IG_SYNC_TABLES[key]).select("*");
      if(r.error){ if(igSyncMiss((r.error.message||"")+(r.error.code||""))){ setErr(IG_SYNC_TABLES[key]); return false; } throw new Error(r.error.message); }
      const dirtyBy={}; (state[key]||[]).forEach(x=>{ if(x&&x.serverId&&x._dirty) dirtyBy[x.serverId]=x; });
      const srvIds=new Set((r.data||[]).map(x=>x.id));
      const mapped=(r.data||[]).map(x=>dirtyBy[x.id]||Object.assign({},(x.data||{}),{serverId:x.id,_srvUpdatedAt:x.updated_at}));
      /* سجلات محلية لسه مترفعتش: من غير serverId، أو معدّلة (_dirty) وملهاش صف على السيرفر */
      const local=(state[key]||[]).filter(x=>x&&(!x.serverId||(x._dirty&&!srvIds.has(x.serverId))));
      state[key]=mapped; local.forEach(rec=>state[key].push(rec));
      /* كل سجل معلّق بيتحاول لوحده؛ فشل واحد ما يضيّعش الباقي من الذاكرة — وبعدها نبلّغ بالفشل بدل ما نعلّم «تمت المزامنة» */
      let pushErr=null;
      for(const rec of state[key]){ if((rec._dirty||!rec.serverId)&&!rec._pendOther){ try{ await igSyncPush(key,rec); }catch(e){
        if(e&&e.igConflict){ igApplyConflict(key,rec,e.srvRow); nConf++; }
        else{ rec._dirty=true; hrPendPut(key,rec); pushErr=pushErr||e; console.warn("push failed",key,e); } } } }
      if(pushErr) throw pushErr;
    }
    if(nConf) toast(nConf+" سجل اتعدّل من مستخدم آخر أثناء غيابك — اتحمّلت نسخة السيرفر وتعديلاتك المحلية عليها ما اتحفظتش. راجعها وأعد التعديل",true);
    if(kind==="hr"){ const okC=await hrCatLoadAll(); if(!okC) return false; }
    setErr(""); if(kind==="hr") hrSynced=true; else conSynced=true;
    saveState(); return true;
  }catch(e){ console.warn(kind+" sync load failed",e); setErr(kind==="hr"?(hrSyncErr||"hr"):(conSyncErr||"con")); return false; }
}
let hrErrPage="",conErrPage="";
function igSyncEnsure(kind){
  const HR_PAGES=["hrReports","hrEmployees","hrSalaryItems","hrAdvances","hrPayroll","hrPayPeriods","hrAppointments","hrTransfers","hrPenalties","hrRewards","hrLeaves","hrErrands","hrTerminations","hrSuspensions","hrApprovals","hrMy","hrJobs","hrQuals","hrNats","hrRels","hrDocs","hrAdvTypes","hrAdvReport","hrAdvStatement","hrEvalPts","hrHireReasons","hrOtReasons","hrExitReasons","hrQualClass","hrGovs","hrCities","hrEmpCats","hrInsOffices","hrMedProv","hrDeductEnts","hrLeaveTypes","hrPenRewTypes","hrEmpStatus","hrTermStatus"];
  if(kind==="hr"){
    if(hrSynced||hrLoading) return; if(hrSyncErr&&hrErrPage===currentPage) return; hrLoading=true;
    igSyncLoad("hr").then(ok=>{ hrErrPage=ok?"":currentPage; }).finally(()=>{ hrLoading=false; if(hrSynced&&HR_PAGES.indexOf(currentPage)>=0) go(currentPage); });
  }else{
    if(conSynced||conLoading) return; if(conSyncErr&&conErrPage===currentPage) return; conLoading=true;
    igSyncLoad("con").then(ok=>{ conErrPage=ok?"":currentPage; }).finally(()=>{ conLoading=false; if(conSynced&&["conContracts","conCerts","conTenders","conProjects"].indexOf(currentPage)>=0) go(currentPage); });
  }
}
if(!state.hrEmployees) state.hrEmployees=[];
if(!state.hrMoves) state.hrMoves=[];
if(!state.hrAdvances) state.hrAdvances=[];
/* ============ أدلة الموارد البشرية (الوظائف/المؤهلات/الجنسيات/الديانات/الوثائق/أرقام السلف) ============
   جدول سيرفر واحد hr_catalogs (kind + data jsonb) — نفس نمط مزامنة جداول HR: فشل مغلق محليًا حتى تشغيل ملف SQL.
   مسلسل العرض تلقائي؛ «الرقم» فريد داخل كل دليل؛ الحذف ممنوع لو الدليل مستخدم؛ الصلاحيات شاشة لكل دليل (الأدمن يوزّعها، لا منح تلقائي). */
const HR_CATALOGS=[
  {key:"hrJobs",kind:"jobs",page:"hrJobs",label:"الوظائف",codeLabel:"رقم الوظيفة",nameLabel:"اسم الوظيفة"},
  {key:"hrQuals",kind:"quals",page:"hrQuals",label:"أرقام المؤهلات",codeLabel:"رقم المؤهل",nameLabel:"اسم المؤهل"},
  {key:"hrNats",kind:"nats",page:"hrNats",label:"أرقام الجنسيات",codeLabel:"رقم الجنسية",nameLabel:"اسم الجنسية"},
  {key:"hrRels",kind:"rels",page:"hrRels",label:"أرقام الديانات",codeLabel:"رقم الديانة",nameLabel:"اسم الديانة"},
  {key:"hrDocs",kind:"docs",page:"hrDocs",label:"أرقام الوثائق",codeLabel:"رقم الوثيقة",nameLabel:"اسم الوثيقة"},
  {key:"hrAdvTypes",kind:"advtypes",page:"hrAdvTypes",label:"أرقام السلف",codeLabel:"رقم السلفة",nameLabel:"اسم السلفة",hasAccount:true},
  {key:"hrEvalPts",kind:"evalpts",page:"hrEvalPts",label:"أرقام نقاط التقييم",codeLabel:"رقم النقطة",nameLabel:"اسم النقطة"},
  {key:"hrHireReasons",kind:"hirereasons",page:"hrHireReasons",label:"أرقام أسباب التعيين",codeLabel:"رقم السبب",nameLabel:"اسم السبب"},
  {key:"hrOtReasons",kind:"otreasons",page:"hrOtReasons",label:"أرقام أسباب الوقت الإضافي",codeLabel:"رقم السبب",nameLabel:"اسم السبب"},
  {key:"hrExitReasons",kind:"exitreasons",page:"hrExitReasons",label:"أرقام أسباب الخروج",codeLabel:"رقم السبب",nameLabel:"اسم السبب"},
  {key:"hrQualClass",kind:"qualclass",page:"hrQualClass",label:"أرقام تصنيف المؤهلات",codeLabel:"رقم التصنيف",nameLabel:"اسم التصنيف"},
  {key:"hrGovs",kind:"govs",page:"hrGovs",label:"أرقام المحافظات",codeLabel:"رقم المحافظة",nameLabel:"اسم المحافظة"},
  {key:"hrCities",kind:"cities",page:"hrCities",label:"أرقام المدن",codeLabel:"رقم المدينة",nameLabel:"اسم المدينة"},
  {key:"hrEmpCats",kind:"empcats",page:"hrEmpCats",label:"أرقام فئات الموظف",codeLabel:"رقم الفئة",nameLabel:"اسم الفئة"},
  {key:"hrInsOffices",kind:"insoffices",page:"hrInsOffices",label:"أرقام مكاتب التأمينات",codeLabel:"رقم المكتب",nameLabel:"اسم المكتب"},
  {key:"hrMedProv",kind:"medprov",page:"hrMedProv",label:"أرقام الجهات العلاجية",codeLabel:"رقم الجهة",nameLabel:"اسم الجهة"},
  {key:"hrDeductEnts",kind:"deductents",page:"hrDeductEnts",label:"أرقام جهات الخصم",codeLabel:"رقم الجهة",nameLabel:"اسم الجهة"},
  {key:"hrLeaveTypes",kind:"leavetypes",page:"hrLeaveTypes",label:"أرقام أنواع الإجازات",codeLabel:"رقم النوع",nameLabel:"اسم النوع"},
  {key:"hrPenRewTypes",kind:"penrewtypes",page:"hrPenRewTypes",label:"أرقام أنواع الجزاءات / المكافآت",codeLabel:"رقم النوع",nameLabel:"اسم النوع"},
  {key:"hrEmpStatus",kind:"empstatus",page:"hrEmpStatus",label:"أرقام حالات الموظف",codeLabel:"رقم الحالة",nameLabel:"اسم الحالة"},
  {key:"hrTermStatus",kind:"termstatus",page:"hrTermStatus",label:"أرقام حالات إنهاء الخدمة",codeLabel:"رقم الحالة",nameLabel:"اسم الحالة"},
  {key:"hrPayCfg",kind:"paycfg",page:"hrPayCfg",label:"إعدادات احتساب الرواتب",codeLabel:"",nameLabel:"",hidden:true}
];
HR_CATALOGS.forEach(d=>{ if(!state[d.key]) state[d.key]=[]; });
function hrCatDef(x){ return HR_CATALOGS.find(d=>d.key===x)||HR_CATALOGS.find(d=>d.page===x); }
/* الرقم التالي المتاح في دليل: نفس منطق hrNextEmpCode (البادئة الأكثر استخدامًا + أكبر رقم + 1، بنفس عدد الخانات)، مع تخطي أي رقم مجرَّب سبق تعارضه على السيرفر.
   v10: لحل تعارض 23505 على الفهرس hr_catalogs_kind_no_uq عند إضافة جهازين نفس الرقم في نفس الدليل قبل المزامنة. */
function hrNextCatNo(key,extraTaken){
  const list=(state[key]||[]), taken=new Set(list.map(x=>String(x.no||"").trim().toUpperCase()));
  (extraTaken||[]).forEach(n=>taken.add(String(n||"").trim().toUpperCase()));
  const groups={};
  list.forEach(x=>{ const m=/^(.*?)(\d+)$/.exec(String(x.no||"").trim()); if(!m) return; const g=groups[m[1]]=groups[m[1]]||{n:0,max:0,len:0}; g.n++; if(+m[2]>=g.max){ g.max=+m[2]; g.len=m[2].length; } });
  let pre="", best=null; Object.keys(groups).forEach(k=>{ if(!best||groups[k].n>best.n){ best=groups[k]; pre=k; } });
  let n=(best?best.max:0)+1; const len=best?best.len:0, mk=x=>pre+String(x).padStart(len,"0");
  while(taken.has(mk(n).toUpperCase())) n++;
  return mk(n);
}
/* أرقام الدليل الموجودة على السيرفر (لاقتراح أول رقم حر فعلًا عند التعارض) — أي فشل في القراءة بيرجّع مجموعة فارغة ونكمّل بالأرقام المحلية فقط */
async function hrCatSrvNos(key){
  const d=hrCatDef(key); if(!d) return new Set();
  try{
    const r=await sb.from("hr_catalogs").select("data").eq("kind",d.kind);
    if(r.error||!r.data) return new Set();
    return new Set(r.data.map(x=>String((x.data||{}).no||"").trim().toUpperCase()).filter(Boolean));
  }catch(e){ return new Set(); }
}
async function hrCatPush(key,rec){
  const d=hrCatDef(key); if(!d||!rec) return null;
  const body={kind:d.kind,data:Object.assign({},rec),updated_at:new Date().toISOString()};
  delete body.data.serverId;
  Object.keys(body.data).forEach(k=>{ if(k.charAt(0)==="_") delete body.data[k]; });
  if(rec.serverId){
    try{
      if(await igGuardedUpdate("hr_catalogs",key,rec,body)) return rec.serverId;
    }catch(e){
      /* تعارض رقم أثناء التعديل المحمي: نكمل لمسار الـ upsert مع إعادة المحاولة برقم جديد بدل رمي الخطأ الخام */
      if(!(e&&e.igDup==="catNo")) throw e;
    }
    body.id=rec.serverId;
  }
  /* v10: تعارض الرقم الفريد (23505 على hr_catalogs_kind_no_uq) — جهاز آخر أخذ نفس الرقم قبل المزامنة.
     نعيد المحاولة تلقائيًا حتى 3 مرات بأرقام متتالية حرة (محليًا + على السيرفر)، والفهرس الفريد يبقى خط الدفاع الأخير على السيرفر. */
  const origNo=rec.no, tried=new Set([String(rec.no||"").trim().toUpperCase()]);
  let srvNos=null, lastErr=null, renamed=false;
  for(let attempt=0; attempt<=3; attempt++){
    const r=await sb.from("hr_catalogs").upsert(body).select();
    if(!r.error){
      const row=(r.data||[])[0]; if(row&&row.id){ rec.serverId=row.id; if(row.updated_at) rec._srvUpdatedAt=row.updated_at; }
      delete rec._dirty; hrPendDrop(key,rec.id);
      if(renamed){ try{ toast("الرقم «"+origNo+"» في دليل «"+d.label+"» كان مستخدم على جهاز آخر — اتغيّر تلقائيًا إلى «"+rec.no+"»"); }catch(_){ } }
      return rec.serverId||null;
    }
    const ge=igSrvErr(r.error); lastErr=ge;
    if(ge.igDup!=="catNo"||attempt>=3) break;
    if(!srvNos) srvNos=await hrCatSrvNos(key);
    srvNos.forEach(n=>tried.add(n));
    const nc=hrNextCatNo(key,tried);
    if(!nc||tried.has(String(nc).trim().toUpperCase())) break;
    tried.add(String(nc).trim().toUpperCase());
    renamed=true; rec.no=nc; body.data.no=nc;
  }
  if(lastErr&&lastErr.igDup==="catNo"){
    lastErr.igCatNoConflict=true; lastErr.catKey=key; lastErr.catLabel=d.label; lastErr.catNo=rec.no;
    lastErr.message=renamed
      ? "الرقم «"+origNo+"» في دليل «"+d.label+"» مستخدم على جهاز آخر، وكل الأرقام التالية المقترحة تلقائيًا كانت مستخدمة أيضًا — أعد تسميته يدويًا من شاشة الدليل ثم احفظ مرة أخرى"
      : "الرقم «"+origNo+"» في دليل «"+d.label+"» مستخدم على جهاز آخر — أعد تسميته من شاشة الدليل ثم احفظ مرة أخرى";
    throw lastErr;
  }
  throw lastErr||new Error("تعذّر رفع السجل");
}
function hrCatPushBg(key,rec){
  if(!rec) return;
  rec._dirty=true; hrPendPut(key,rec);
  hrCatPush(key,rec).then(()=>saveState()).catch(e=>{ if(e&&e.igConflict){ igApplyConflict(key,rec,e.srvRow); saveState(); toast(IG_CONFLICT_MSG,true); try{ go(currentPage); }catch(_){ } return; } if(e&&e.igCatNoConflict){ rec._dirty=true; hrPendPut(key,rec); saveState(); hrSyncErr=hrSyncErr||"hr_catalogs"; toast(e.message,true); try{ go(currentPage); }catch(_){ } return; } rec._dirty=true; hrPendPut(key,rec); hrSyncErr=hrSyncErr||"hr_catalogs"; toast("تعذّر رفع السجل للسيرفر — محفوظ مؤقتًا على هذا الجهاز وسيُعاد رفعه تلقائيًا عند فتح الشاشة. لا تمسح بيانات المتصفح قبل نجاح المزامنة: "+((e&&e.message)||e),true); });
}
async function hrCatLoadAll(){
  try{
    const r=await sb.from("hr_catalogs").select("*");
    if(r.error){ if(igSyncMiss((r.error.message||"")+(r.error.code||""))){ hrSyncErr=hrSyncErr||"hr_catalogs"; return false; } throw new Error(r.error.message); }
    const byKind={}; (r.data||[]).forEach(x=>{ (byKind[x.kind]=byKind[x.kind]||[]).push(Object.assign({},(x.data||{}),{serverId:x.id,_srvUpdatedAt:x.updated_at})); });
    let pushErr=null,nConf=0,catErr=null;
    for(const d of HR_CATALOGS){
      const dirtyBy={}; (state[d.key]||[]).forEach(x=>{ if(x&&x.serverId&&x._dirty) dirtyBy[x.serverId]=x; });
      const srvIds=new Set((byKind[d.kind]||[]).map(x=>x.serverId));
      const local=(state[d.key]||[]).filter(x=>x&&(!x.serverId||(x._dirty&&!srvIds.has(x.serverId))));
      state[d.key]=(byKind[d.kind]||[]).map(x=>dirtyBy[x.serverId]||x); local.forEach(rec=>state[d.key].push(rec));
      for(const rec of state[d.key]){ if(rec._dirty||!rec.serverId){ try{ await hrCatPush(d.key,rec); }catch(e){
        if(e&&e.igConflict){ igApplyConflict(d.key,rec,e.srvRow); nConf++; }
        else if(e&&e.igCatNoConflict){ rec._dirty=true; hrPendPut(d.key,rec); catErr=catErr||e; console.warn("catalog no conflict",d.key,e.message); }
        else{ rec._dirty=true; hrPendPut(d.key,rec); pushErr=pushErr||e; console.warn("catalog push failed",d.key,e); } } } }
    }
    /* v10: تعارض رقم واحد في دليل ما يوقفش مزامنة باقي الأدلة — السجل يفضل معلّق لحد ما المستخدم يعيد تسميته، وباقي المزامنة تكمّل */
    if(catErr) toast(catErr.message,true);
    if(pushErr) throw pushErr;
    if(nConf) toast(nConf+" سجل من الأدلة اتعدّل من مستخدم آخر — اتحمّلت نسخة السيرفر وتعديلاتك المحلية عليها ما اتحفظتش",true);
    return true;
  }catch(e){ console.warn("hr catalogs sync failed",e); hrSyncErr=hrSyncErr||"hr_catalogs"; return false; }
}
function viewHrCatalog(page){
  const d=hrCatDef(page); if(!d) return '<div class="card"><div class="body"><p style="color:var(--text-dim)">الكتالوج غير معرّف — تحقق من اسم الصفحة أو أعد تحميل النظام.</p></div></div>';
  const rows=state[d.key]||[];
  return `<h2>${d.label}</h2>${hrLocalNote()}
  <div class="toolbar no-print"><button class="btn primary" onclick="hrCatForm('${d.page}')">+ ${d.nameLabel} جديد</button></div>
  <div class="card"><table><thead><tr><th>مسلسل</th><th>${d.codeLabel}</th><th>${d.nameLabel}</th>${d.hasAccount?"<th>الحساب</th>":""}<th></th></tr></thead><tbody>
  ${rows.map((r,i)=>`<tr><td>${i+1}</td><td>${escapeHtml(r.no||"")}</td><td>${escapeHtml(r.name||"")}</td>${d.hasAccount?`<td>${escapeHtml(r.accountCode?(r.accountCode+" — "+(r.accountName||"")):"—")}</td>`:""}
  <td class="no-print"><button class="btn sm" onclick="hrCatForm('${d.page}','${r.id}')">تعديل</button> <button class="btn ghost sm" onclick="hrCatDel('${d.page}','${r.id}')">حذف</button></td></tr>`).join("")||`<tr><td colspan="${d.hasAccount?5:4}">لا توجد سجلات بعد</td></tr>`}
  </tbody></table></div>`;
}
/* حقل الربط (id) لكل دليل في سجلات الموظفين والحركات والسلف. أي دليل مستخدم في أي سجل بيتمنع حذفه. */
const HR_CAT_FIELDS={hrJobs:["jobId"],hrQuals:["qualId"],hrNats:["natId"],hrRels:["relId"],hrEvalPts:["evalPtId"],hrHireReasons:["hireReasonId"],hrOtReasons:["otReasonId"],hrExitReasons:["exitReasonId"],hrQualClass:["qualClassId"],hrGovs:["govId"],hrCities:["cityId"],hrEmpCats:["empCatId"],hrInsOffices:["insOfficeId"],hrMedProv:["medProvId"],hrDeductEnts:["deductEntId"],hrLeaveTypes:["leaveTypeId"],hrPenRewTypes:["penRewTypeId"],hrEmpStatus:["empStatusId"],hrTermStatus:["termStatusId"]};
function hrCatUsed(page,id){
  const d=hrCatDef(page); if(!d) return "";
  const emps=state.hrEmployees||[];
  const empHit=p=>{ const e=emps.find(p); return e?("الموظف "+(e.name||"")):""; };
  if(d.key==="hrDocs") return empHit(x=>(x.docs||[]).some(y=>y.docId===id));
  if(d.key==="hrAdvTypes"){ const a=(state.hrAdvances||[]).find(x=>x.advTypeId===id); return a?("طلب سلفة ("+hrEmpName(a.empId)+")"):""; }
  const fl=HR_CAT_FIELDS[d.key]; if(!fl) return "";
  const eh=empHit(x=>fl.some(f=>x[f]===id)); if(eh) return eh;
  const mv=(state.hrMoves||[]).find(m=>fl.some(f=>m[f]===id||(m.data&&m.data[f]===id)));
  return mv?("حركة "+(HR_MOVE_TYPES[mv.page]||"")+" ("+hrEmpName(mv.empId)+")"):"";
}
async function hrCatForm(page,id){
  const d=hrCatDef(page); if(!d) return;
  const rows=state[d.key]||[];
  const r=id?rows.find(x=>x.id===id):{id:hrNewId("hc"),no:"",name:""};
  if(d.hasAccount&&typeof mdAccEnsure==="function"){ try{ await mdAccEnsure(); }catch(_){ } }
  openModal((id?"تعديل ":"")+d.nameLabel,`
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px">
    <label class="fld"><span>${d.codeLabel}</span><input class="inp" id="hcfNo" value="${escapeAttr(r.no||"")}"></label>
    <label class="fld"><span>${d.nameLabel}</span><input class="inp" id="hcfName" value="${escapeAttr(r.name||"")}"></label>
    ${d.hasAccount?mdAccHtml("hcfAcc",{accountId:r.accountId||"",accountCode:r.accountCode||"",accountName:r.accountName||""},"الحساب (مدين السلفة)"):""}
  </div>`,()=>{
    const _act=id?"edit":"add";
    if(!can(d.page,_act)){ toast("لا تملك صلاحية "+(_act==="edit"?"التعديل":"الإضافة"),true); return false; }
    const no=document.querySelector("#hcfNo").value.trim(), name=document.querySelector("#hcfName").value.trim();
    if(!no){ toast(d.codeLabel+" مطلوب",true); return false; }
    if(!name){ toast(d.nameLabel+" مطلوب",true); return false; }
    if(rows.some(x=>x.id!==r.id&&String(x.no)===no)){ toast(d.codeLabel+" مستخدم من قبل في هذا الدليل",true); return false; }
    const rec=Object.assign({},r,{no,name});
    if(d.hasAccount){ const a=mdAccRead("hcfAcc"); if(!a.accountId){ toast("اختر الحساب من دليل الحسابات",true); return false; } rec.accountId=a.accountId; rec.accountCode=a.accountCode; rec.accountName=a.accountName; }
    const i=(state[d.key]||[]).findIndex(x=>x.id===r.id);
    if(i>=0) state[d.key][i]=rec; else state[d.key].push(rec);
    saveState(); hrCatPushBg(d.key,rec); hrAudit(i>=0?"cat_edit":"cat_add",(i>=0?"تعديل ":"إضافة ")+d.label+": "+no+" — "+name); toast("تم الحفظ"); go(d.page); return true; });
}
async function hrCatDel(page,id){
  const d=hrCatDef(page); if(!d) return;
  if(!can(d.page,"delete")){ toast("لا تملك صلاحية الحذف",true); return; }
  const rows=state[d.key]||[]; const r=rows.find(x=>x.id===id); if(!r) return;
  const used=hrCatUsed(page,id);
  if(used){ toast("لا يمكن الحذف — مستخدم في "+used,true); return; }
  if(!await askConfirm("حذف «"+(r.name||r.no)+"»؟")) return;
  if(window.__hrCatDelBusy){ toast("جاري تنفيذ حذف آخر — انتظر لحظة",true); return; }
  window.__hrCatDelBusy=true;
  try{
    /* السيرفر الأول: مكتبة supabase-js بترجّع {error} ومش بترمي استثناء، فالـ try/catch وحده كان بيعدّي الفشل ويقول «تم الحذف».
       ما بنمسحش من الجهاز غير بعد تأكيد السيرفر. */
    if(r.serverId){
      try{
        const dr=await sb.from("hr_catalogs").delete().eq("id",r.serverId).select();
        if(dr.error) throw new Error(dr.error.message);
        if(!(dr.data||[]).length){
          /* ما رجعش صفوف: يا إما اتحذف قبل كده يا إما RLS منعت من غير error — نتأكد بقراءة الصف */
          const chk=await sb.from("hr_catalogs").select("id").eq("id",r.serverId).limit(1);
          if(chk.error) throw new Error(chk.error.message);
          if((chk.data||[]).length) throw new Error("السيرفر رفض الحذف (غالبًا سياسة الأمان RLS تمنع الحذف)");
        }
      }catch(e){ toast("لم يتم الحذف — تعذّر الحذف من السيرفر: "+((e&&e.message)||e),true); return; }
    }
    state[d.key]=(state[d.key]||[]).filter(x=>x.id!==id); hrPendDrop(d.key,id); saveState(); hrAudit("cat_del","حذف من "+d.label+": "+(r.no||"")+" — "+(r.name||""));
    toast("تم الحذف"); go(d.page);
  }finally{ window.__hrCatDelBusy=false; }
}
function hrEmp(id){ return (state.hrEmployees||[]).find(e=>e.id===id); }
/* كود الموظف التالي: بنكمّل على نمط الأكواد الموجودة (البادئة الأكثر استخدامًا + أكبر رقم + 1، بنفس عدد الخانات)، وبنتخطى أي كود مستخدم.
   القديم كان «EMP-» + (عدد الموظفين + 1) فكان بيتكرر بعد أي حذف أو لو موظفين اتضافوا بالتوازي. */
function hrNextEmpCode(){
  const list=(state.hrEmployees||[]), taken=new Set(list.map(e=>String(e.code||"").trim().toUpperCase())), groups={};
  list.forEach(e=>{ const m=/^(.*?)(\d+)$/.exec(String(e.code||"").trim()); if(!m) return; const g=groups[m[1]]=groups[m[1]]||{n:0,max:0,len:0}; g.n++; if(+m[2]>=g.max){ g.max=+m[2]; g.len=m[2].length; } });
  let pre="EMP-", best=null; Object.keys(groups).forEach(k=>{ if(!best||groups[k].n>best.n){ best=groups[k]; pre=k; } });
  let n=(best?best.max:0)+1; const len=best?best.len:0, mk=x=>pre+String(x).padStart(len,"0");
  while(taken.has(mk(n).toUpperCase())) n++;
  return mk(n);
}
/* فحص الرقم القومي المصري: 14 رقم، قرن (2/3)، تاريخ ميلاد صحيح مش في المستقبل، كود محافظة صحيح. بيرجّع تاريخ الميلاد والنوع المستخرجين */
const HR_GOV_CODES=new Set(["01","02","03","04","11","12","13","14","15","16","17","18","19","21","22","23","24","25","26","27","28","29","31","32","33","34","35","88"]);
function hrDigits(v){ return String(v==null?"":v).trim().replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d)); }
function hrNatIdCheck(v){
  const s=hrDigits(v);
  if(!/^\d{14}$/.test(s)) return {ok:false,msg:"الرقم القومي لازم يكون 14 رقمًا (أرقام فقط)"};
  if(s[0]!=="2"&&s[0]!=="3") return {ok:false,msg:"الرقم القومي غير صحيح — أول رقم لازم يكون 2 أو 3"};
  const y=(s[0]==="2"?1900:2000)+(+s.slice(1,3)), m=+s.slice(3,5), d=+s.slice(5,7), dt=new Date(Date.UTC(y,m-1,d));
  if(dt.getUTCFullYear()!==y||dt.getUTCMonth()!==m-1||dt.getUTCDate()!==d) return {ok:false,msg:"تاريخ الميلاد المضمّن في الرقم القومي غير صحيح"};
  if(dt.getTime()>Date.now()) return {ok:false,msg:"تاريخ الميلاد المضمّن في الرقم القومي في المستقبل"};
  if(!HR_GOV_CODES.has(s.slice(7,9))) return {ok:false,msg:"كود المحافظة المضمّن في الرقم القومي غير صحيح"};
  const p2=x=>String(x).padStart(2,"0");
  return {ok:true,digits:s,birth:y+"-"+p2(m)+"-"+p2(d),male:(+s[12])%2===1};
}
function hrEmpName(id){ const e=hrEmp(id); return e?e.name:"—"; }
const HR_LOCAL_NOTE=`<div class="chip warn" style="display:block;margin-bottom:8px">⚠ بيانات محلية على هذا الجهاز — غير متزامنة مع السيرفر حتى تشغيل ملف SQL المرحلي المحتجز في Supabase</div>`;
function hrLocalNote(){
  /* gz73: فصل سجلاتك عن سجلات مستخدم تاني + زر إعادة رفع */
  let mine=0,other=0;
  try{ const o=hrPendRead(), me=hrPendUid();
    Object.keys(o).forEach(k=>{ Object.keys(o[k]||{}).forEach(id=>{ const r=o[k][id]; if(!r) return; if(r._pendBy&&me&&r._pendBy!==me) other++; else mine++; }); });
  }catch(_){ }
  const n=mine+other;
  const _wipe=n?` <button type="button" class="btn ghost sm" onclick="hrPendWipe()">مسح المعلّق من هذا الجهاز</button>`:"";
  const _retry=mine?` <button type="button" class="btn ghost sm" onclick="igAdvRetryAll()">⬆ إعادة محاولة الرفع</button>`:"";
  const _bits=[];
  if(mine) _bits.push(mine+" سجل ليك لسه ما اترفعش للسيرفر — محفوظ على الجهاز وهيتعاد رفعه تلقائيًا");
  if(other) _bits.push(other+" سجل محفوظ من مستخدم آخر على هذا الجهاز — بيتعرض معلّم وما بيترفعش باسمك");
  const _txt=_bits.join(" — ");
  if(hrSynced&&!hrSyncErr) return n?`<div class="chip warn" style="display:block;margin-bottom:8px">⚠ ${_txt}${_retry}${_wipe}</div>`:"";
  return `<div class="chip warn" style="display:block;margin-bottom:8px">⚠ غير متزامن مع السيرفر${_txt?" — "+_txt:" — ما فيش سجلات معلّقة على هذا الجهاز"}. لا تمسح بيانات المتصفح قبل المزامنة، وراجع تثبيت ملف SQL وصلاحيات الجداول في Supabase${_retry}${_wipe}</div>`;
}
function conLocalNote(){ return (conSynced&&!conSyncErr)?"":`<div class="chip warn" style="display:block;margin-bottom:8px">⚠ بيانات محلية على هذا الجهاز — غير متزامنة مع السيرفر ولا تظهر للمستخدمين الآخرين حتى تشغيل ملف SQL المرحلي المحتجز في Supabase</div>`; }
/* ===== تقارير الموارد البشرية: قراءة فقط من بيانات الموظفين والحركات والكشوف المحفوظة، بلا كتابة وبلا SQL ===== */
var hrRptTab="emp", hrRptF={co:"",st:"",year:String(new Date().getFullYear()),from:"",to:"",kind:"",month:new Date().toISOString().slice(0,7)};
const HR_RPT_TABS=[["emp","قائمة الموظفين"],["leave","أرصدة الإجازات"],["penrew","الجزاءات والمكافآت"],["pay","كشف الرواتب الشهري"]];

function hrRptData(){
  const F=hrRptF, esc=escapeHtml, emps=(state.hrEmployees||[]);
  if(hrRptTab==="emp"){
    const rows=emps.filter(e=>(!F.co||String(e.company||"")===F.co)&&(!F.st||hrEmpStateOn(e).k===F.st))
      .sort((a,b)=>String(a.code||"").localeCompare(String(b.code||""),"en",{numeric:true}))
      .map(e=>[e.code||"",e.name||"",e.company||"",e.jobName||e.job||"",e.hireDate||"",hrEmpStateOn(e).t,fmt(e.insSalary||0)]);
    return {title:"قائمة الموظفين",file:"HR_Employees",head:["الكود","الاسم","الشركة","الوظيفة","تاريخ التعيين","الحالة","أجر التأمينات"],rows,tot:null,num:[6]};
  }
  if(hrRptTab==="leave"){
    const yr=F.year||String(new Date().getFullYear());
    const list=emps.filter(e=>(!F.co||String(e.company||"")===F.co)&&hrEmpStateOn(e,yr+"-12-31").k!=="term");
    let tE=0,tU=0,tL=0;
    const rows=list.map(e=>{ const b=hrLeaveBalance(e.id,yr); tE+=b.ent; tU+=b.used; tL+=b.left; return [e.code||"",e.name||"",e.company||"",String(b.ent),String(b.used),String(b.left)]; });
    return {title:"أرصدة الإجازات "+yr,file:"HR_Leave_Balances",head:["الكود","الاسم","الشركة","الاستحقاق السنوي","المستخدم","المتبقي"],rows,tot:["الإجمالي","","",String(tE),String(tU),String(tL)],num:[3,4,5]};
  }
  if(hrRptTab==="penrew"){
    const pages=F.kind==="pen"?["hrPenalties"]:F.kind==="rew"?["hrRewards"]:["hrPenalties","hrRewards"];
    const ms=(state.hrMoves||[]).filter(m=>m&&pages.includes(m.page)&&m.status==="approved"&&(!F.from||String(m.date)>=F.from)&&(!F.to||String(m.date)<=F.to))
      .filter(m=>{ const e=hrEmp(m.empId); return !F.co||(e&&String(e.company||"")===F.co); })
      .sort((a,b)=>String(a.date).localeCompare(String(b.date)));
    let tP=0,tR=0;
    const rows=ms.map(m=>{ const a=+m.amount||0; if(m.page==="hrPenalties") tP+=a; else tR+=a; return [hrEmpName(m.empId),m.date||"",m.page==="hrPenalties"?"جزاء":"مكافأة",hrMoveSummary(m),fmt(a)]; });
    const tot=["الإجمالي","","","جزاءات: "+fmt(tP)+" · مكافآت: "+fmt(tR),fmt(tR-tP)];
    return {title:"الجزاءات والمكافآت المعتمدة",file:"HR_Penalties_Rewards",head:["الموظف","التاريخ","النوع","البيان","القيمة"],rows,tot,num:[4],note:"الإجمالي الأخير = المكافآت ناقص الجزاءات"};
  }
  const runs=(state.hrPayrollRuns||[]).filter(r=>r&&r.month===F.month&&["approved","posted","legacy"].includes(r.status));
  const rr=[]; runs.forEach(r=>(r.rows||[]).forEach(x=>rr.push(x)));
  const T=hrPayTotals(rr), c=(k,x)=>fmt(+x[k]||0);
  const rows=rr.map(x=>[x.name||"",c("gross",x),c("insEmp",x),c("tax",x),c("adv",x),c("absDed",x),c("pens",x),c("net",x)]);
  return {title:"كشف الرواتب الشهري "+F.month,file:"HR_Payroll_"+F.month,head:["الموظف","الإجمالي","تأمينات","ضريبة","أقساط سلف","غياب","جزاءات","الصافي"],rows,tot:rows.length?["الإجمالي",fmt(T.gross),fmt(T.insEmp),fmt(T.tax),fmt(T.adv),fmt(T.absDed),fmt(T.pens),fmt(T.net)]:null,num:[1,2,3,4,5,6,7],empty:"لا يوجد كشف معتمد أو مرحّل لهذا الشهر. الكشوف المسودة لا تظهر هنا."};
}
function hrRptTableHtml(d,print){
  const esc=escapeHtml, num=new Set(d.num||[]);
  const th=d.head.map(h=>`<th>${esc(h)}</th>`).join("");
  const tr=r=>`<tr>${r.map((v,i)=>`<td${num.has(i)?' style="text-align:center"':""}>${esc(String(v))}</td>`).join("")}</tr>`;
  const body=d.rows.map(tr).join("")||`<tr><td colspan="${d.head.length}">${esc(d.empty||"لا توجد بيانات")}</td></tr>`;
  const foot=d.tot?`<tfoot><tr>${d.tot.map(v=>`<td style="font-weight:800">${esc(String(v))}</td>`).join("")}</tr></tfoot>`:"";
  return `<table><thead><tr>${th}</tr></thead><tbody>${body}</tbody>${foot}</table>`;
}
function hrRptSet(k,v){ hrRptF[k]=v; hrRptRender(); }
function hrRptTabGo(t){ hrRptTab=t; hrRptRender(); }
function hrRptRender(){ const c=document.getElementById("content"); if(c&&currentPage==="hrReports") c.innerHTML=viewHrReports(); }
function viewHrReports(){
  const F=hrRptF, d=hrRptData(), esc=escapeHtml;
  const cos=[...new Set((state.hrEmployees||[]).map(e=>String(e.company||"")).filter(Boolean))];
  const fld=(l,inner)=>`<label class="hrr-f"><span>${l}</span>${inner}</label>`;
  const coSel=fld("الشركة",`<select class="inp" onchange="hrRptSet('co',this.value)"><option value="">كل الشركات</option>${cos.map(c=>`<option value="${escapeAttr(c)}" ${F.co===c?"selected":""}>${esc(c)}</option>`).join("")}</select>`);
  let flt="";
  if(hrRptTab==="emp") flt=coSel+fld("الحالة",`<select class="inp" onchange="hrRptSet('st',this.value)"><option value="">الكل</option><option value="act" ${F.st==="act"?"selected":""}>نشط</option><option value="susp" ${F.st==="susp"?"selected":""}>موقوف</option><option value="term" ${F.st==="term"?"selected":""}>منتهي الخدمة</option></select>`);
  else if(hrRptTab==="leave") flt=coSel+fld("السنة",`<input class="inp" type="number" min="2000" max="2100" value="${escapeAttr(F.year)}" onchange="hrRptSet('year',this.value)">`);
  else if(hrRptTab==="penrew") flt=coSel+fld("من",`<input class="inp" type="date" value="${escapeAttr(F.from)}" onchange="hrRptSet('from',this.value)">`)+fld("إلى",`<input class="inp" type="date" value="${escapeAttr(F.to)}" onchange="hrRptSet('to',this.value)">`)+fld("النوع",`<select class="inp" onchange="hrRptSet('kind',this.value)"><option value="">الجزاءات والمكافآت</option><option value="pen" ${F.kind==="pen"?"selected":""}>جزاءات</option><option value="rew" ${F.kind==="rew"?"selected":""}>مكافآت</option></select>`);
  else flt=fld("الشهر",`<input class="inp" type="month" value="${escapeAttr(F.month)}" onchange="hrRptSet('month',this.value)">`);
  return `<style>.hrr-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px}.hrr-tabs button{height:30px;padding:0 14px;border-radius:8px;border:1px solid #e8d9b8;background:#fff;color:#0f2a52;font-weight:800;font-size:12.5px;cursor:pointer}.hrr-tabs button.on{background:#0f2a52;color:#fff;border-color:#0f2a52;border-bottom:3px solid #d4a017}.hrr-bar{display:flex;gap:8px;align-items:flex-end;flex-wrap:wrap;margin-bottom:6px}.hrr-f{display:flex;flex-direction:column;gap:2px;font-size:11px;color:#7a6a3a;font-weight:700}.hrr-f .inp{height:28px;min-width:130px;font-size:11.5px;padding:0 8px}.hrr-sp{flex:1}</style>
  <h2 style="margin:0 0 6px">تقارير الموارد البشرية</h2>
  <div class="hrr-tabs" role="tablist">${HR_RPT_TABS.map(([k,n])=>`<button type="button" role="tab" class="${hrRptTab===k?"on":""}" onclick="hrRptTabGo('${k}')">${n}</button>`).join("")}</div>
  <div class="hrr-bar no-print">${flt}<span class="hrr-sp"></span><button class="btn sm" type="button" onclick="hrRptPdf()">👁 عرض PDF</button><button class="btn sm" type="button" onclick="hrRptXlsx()">📊 Excel</button></div>
  <div class="card" style="overflow:auto">${hrRptTableHtml(d)}</div>
  ${d.note?`<div style="font-size:11.5px;color:var(--muted);margin-top:4px">${esc(d.note)}</div>`:""}`;
}
function hrRptPdf(){
  if(typeof igPreviewPdf!=='function'||typeof glRptPrintDoc!=='function') return toast("مولّد PDF غير متاح","err");
  const d=hrRptData(); igPreviewPdf(glRptPrintDoc(d.title,hrRptTableHtml(d,true)),d.file,d.title);
}
function hrRptXlsx(){
  if(typeof XLSX==='undefined') return toast("مكتبة Excel غير محمّلة","err");
  const d=hrRptData(), aoa=[['__IG_COMPANY_BRAND__'],[d.title],[],d.head]; d.rows.forEach(r=>aoa.push(r)); if(d.tot) aoa.push(d.tot);
  const ws=XLSX.utils.aoa_to_sheet(aoa); ws['!cols']=d.head.map((h,i)=>({wch:i===3&&hrRptTab==="penrew"?40:Math.max(14,String(h).length+6)}));
  const wb=XLSX.utils.book_new(); wb.Workbook={Views:[{RTL:true}]}; XLSX.utils.book_append_sheet(wb,ws,"Report"); XLSX.writeFile(igXlsxPolish(wb),d.file+".xlsx");
}
function viewHrEmployees(){
  return `<h2>بيانات الموظفين</h2>${hrLocalNote()}
  <div class="toolbar no-print"><button class="btn primary" onclick="hrEmpForm()">+ موظف جديد</button></div>
  <div class="card hr-emp-list"><table><thead><tr><th>الكود</th><th>الاسم</th><th>الشركة</th><th>الوظيفة</th><th>الرقم القومي</th><th>رقم التأمينات</th><th>أجر التأمينات</th><th>الهاتف</th><th>تاريخ التعيين</th><th>الحالة</th><th></th></tr></thead><tbody>
  ${(state.hrEmployees||[]).map(e=>`<tr><td>${escapeHtml(e.code)}</td><td>${escapeHtml(e.name)}</td><td>${escapeHtml(e.company||"")}</td><td>${escapeHtml(e.jobName||e.job||"")}</td><td dir="ltr">${escapeHtml(e.nationalId||"")}</td><td dir="ltr">${escapeHtml(e.insNo||"")}</td><td class="num">${fmt(e.insSalary||0)}</td><td dir="ltr">${escapeHtml(e.phone||"")}</td><td>${e.hireDate||""}</td><td>${hrEmpStateChip(e)}</td>
  <td class="no-print"><button class="btn sm" onclick="hrEmpForm('${e.id}')">تعديل</button> <button class="btn ghost sm" onclick="go('hrSalaryItems');hrSalaryEmp='${e.id}';document.getElementById('content').innerHTML=viewHrSalaryItems()">بنود الراتب</button></td></tr>`).join("")||'<tr><td colspan="11">لا يوجد موظفون بعد</td></tr>'}
  </tbody></table></div>`;
}
/* تسجيل عمليات الموارد البشرية في سجل النشاط (بدون قيم حساسة: لا رقم قومي ولا مبالغ رواتب) */
function hrAudit(type,detail){ try{ audit("hr_"+type,detail); }catch(_){ } }
function hrEmpCatOpts(key,curId,legacyTxt){
  const list=state[key]||[];
  let h=`<option value="">— اختر —</option>`;
  const found=curId&&list.some(x=>x.id===curId);
  if(legacyTxt&&!found) h+=`<option value="__legacy" selected>${escapeHtml(legacyTxt)} (قيمة قديمة غير مرتبطة بالقائمة)</option>`;
  h+=list.map(x=>`<option value="${escapeAttr(x.id)}" ${x.id===curId?"selected":""}>${escapeHtml((x.no||"")+" — "+(x.name||""))}</option>`).join("");
  return h;
}
function hrEmpPhoto(inp){
  const f=inp&&inp.files&&inp.files[0]; if(!f) return;
  const reader=new FileReader();
  reader.onload=()=>{ const im=new Image();
    im.onload=()=>{ try{ const max=320,scale=Math.min(1,max/Math.max(im.width,im.height)),cv=document.createElement("canvas");
      cv.width=Math.max(1,Math.round(im.width*scale)); cv.height=Math.max(1,Math.round(im.height*scale));
      const ctx=cv.getContext("2d"); ctx.fillStyle="#fff"; ctx.fillRect(0,0,cv.width,cv.height); ctx.drawImage(im,0,0,cv.width,cv.height);
      const url=cv.toDataURL("image/webp",.85);
      const h=document.getElementById("hePhoto"); if(h) h.value=url;
      const box=document.getElementById("hePhotoBox"); if(box) box.innerHTML='<img src="'+url+'" style="width:100%;height:100%;object-fit:cover">';
    }catch(err){ toast("تعذر تجهيز الصورة",true); } };
    im.onerror=()=>toast("تعذر قراءة ملف الصورة",true); im.src=reader.result; };
  reader.readAsDataURL(f);
}
function hrEmpPhotoClear(){ const h=document.getElementById("hePhoto"); if(h) h.value=""; const box=document.getElementById("hePhotoBox"); if(box) box.innerHTML='<span style="font-size:11px;color:var(--text-dim);padding:6px;text-align:center">اضغط لإضافة صورة</span>'; }
function hrEmpCatCode(selId,codeId,key){ const el=document.querySelector(selId); const c=(state[key]||[]).find(x=>x.id===(el?el.value:"")); const t=document.querySelector(codeId); if(t) t.value=c?(c.no||""):""; }
/* معرّف فريد (UUID) بدل Date.now() — مفيش تصادم لو مستخدمين اتنين حفظوا في نفس الملّي ثانية */
function hrNewId(p){ try{ if(window.crypto&&crypto.randomUUID) return p+crypto.randomUUID(); }catch(_){ } return p+Date.now().toString(36)+Math.random().toString(36).slice(2,12); }
/* حد السلفة: نسبة السلفة % (من ملف الموظف) × راتبه الشهري (مجموع بنود الاستحقاق الثابتة، وإلا أجر التأمينات). بيشمل الطلبات المفتوحة (طلب/معتمدة) عشان ما يتخطاش الحد بطلبات متفرقة */
function hrAdvLimitInfo(empId){
  const e=hrEmp(empId); if(!e) return {err:"الموظف غير موجود"};
  const pct=parseFloat(e.advPct); if(!(pct>0)) return {pct:0};
  let basis=(e.salaryItems||[]).filter(it=>it.kind!=="ded"&&it.fixed).reduce((n,it)=>n+(+it.value||0),0);
  if(!(basis>0)) basis=+e.insSalary||0;
  return {pct,basis,limit:Math.round(basis*pct)/100};
}
function hrAdvLimitCheck(empId,amt,exceptId){
  const i=hrAdvLimitInfo(empId); if(i.err) return i.err; if(!i.pct) return "";
  if(!(i.basis>0)) return "نسبة السلفة للموظف "+i.pct+"% لكن مفيش راتب مسجّل له (بنود الراتب أو أجر التأمينات) لحساب الحد الأقصى";
  const open=(state.hrAdvances||[]).filter(a=>a.id!==exceptId&&String(a.empId)===String(empId)&&(a.status==="requested"||a.status==="approved")).reduce((n,a)=>n+hrAdvRemaining(a),0);
  if(amt+open>i.limit+0.005) return "المبلغ يتخطى الحد الأقصى للسلفة: "+fmt(i.limit)+" ("+i.pct+"% من "+fmt(i.basis)+")"+(open>0?" — منه "+fmt(open)+" طلبات مفتوحة":"");
  return "";
}
function hrEmpForm(id){
  const e=id?hrEmp(id):{id:hrNewId("emp"),code:hrNextEmpCode(),hireDate:today()};
  window._hrEmpDocs=((e.docs)||[]).map(d=>Object.assign({docId:"",docNo:"",docName:"",num:"",issuePlace:"",issueDateG:"",issueDateH:"",expiryDateG:"",expiryDateH:""},d));
  const _empOpts=cur=>`<option value="">— اختر —</option>`+(state.hrEmployees||[]).filter(x=>x.id!==id).map(x=>`<option value="${escapeAttr(x.id)}" ${x.id===cur?"selected":""}>${escapeHtml(x.name||"")}</option>`).join("");
  let _coCode=""; try{ _coCode=String(CUR_CO||""); }catch(_){ }
  let _coName=""; try{ const _c=(coData.companies||[]).find(x=>String(x.code)===_coCode); if(_c) _coName=_c.name||""; }catch(_){ }
  if(!_coName){ try{ const _s=document.getElementById("loginCompany"); const _t=_s&&_s.selectedIndex>=0?_s.options[_s.selectedIndex].textContent:""; const _p=_t.split("\u2014"); if(_p.length>1) _coName=_p.slice(1).join("\u2014").trim(); }catch(_){ } }
  let _leaves=[]; try{ _leaves=hrOrgLeaves(); }catch(_){ }
  const _orgOpts=`<option value="">— اختر —</option>`+_leaves.map(l=>`<option value="${escapeAttr(String(l.id))}" ${String(e.orgId||"")===String(l.id)?"selected":""}>${escapeHtml(l.code+" — "+l.path)}</option>`).join("");
  openModal((id?"تعديل موظف":"موظف جديد"),`
  <div id="heTabs" style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap">
    <button type="button" class="btn sm primary" id="heTb1" onclick="hrEmpTab('base')">بيانات الموظفين</button>
    <button type="button" class="btn sm ghost" id="heTb2" onclick="hrEmpTab('docs')">بيانات المستندات</button>
    <button type="button" class="btn sm ghost" id="heTb3" onclick="hrEmpTab('other')">بيانات أخرى</button>
    <button type="button" class="btn sm ghost" id="heTb4" onclick="hrEmpTab('rel')">المرافقين</button>
    <button type="button" class="btn sm ghost" id="heTb5" onclick="hrEmpTab('contract')">بيانات العقد</button>
  </div>
  <div id="heTabBase">
  <div class="heHead">
    <div class="heHeadFields">
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin-bottom:10px">
        <label class="fld"><span>رقم الموظف</span><input class="inp" id="heCode" value="${escapeHtml(e.code||"")}" oninput="this.dataset.touched=1"></label>
        <label class="fld" style="display:flex;align-items:center;gap:6px;flex-direction:row"><input type="checkbox" id="heStopOt" ${e.stopOvertime?"checked":""}><span>إيقاف احتساب الوقت الإضافي</span></label>
        <label class="fld" style="display:flex;align-items:center;gap:6px;flex-direction:row"><input type="checkbox" id="heDedIns" ${e.deductIns!==false?"checked":""}><span>خصم التأمينات الاجتماعية من الراتب</span></label>
        <label class="fld" style="display:flex;align-items:center;gap:6px;flex-direction:row"><input type="checkbox" id="heDedTax" ${e.deductTax!==false?"checked":""}><span>خصم ضريبة كسب العمل من الراتب</span></label>
        <label class="fld"><span>مركز التكلفة (لقيد الرواتب)</span><select class="inp" id="heCostCenter"><option value="">— بدون —</option>${(window.__hrCCList||[]).map(c=>`<option value="${escapeAttr(String(c.id))}" ${String(e.costCenterId==null?"":e.costCenterId)===String(c.id)?"selected":""}>${escapeHtml((c.center_code||"")+" — "+(c.center_name||""))}</option>`).join("")}</select></label>
        <label class="fld"><span>مستخدم النظام المرتبط (للعهدة والطلبات)</span><select class="inp" id="heUserNo"><option value="">— غير مرتبط —</option>${(state.users||[]).map(u=>`<option value="${escapeAttr(String(u.no))}" ${String(e.userNo==null?"":e.userNo)===String(u.no)?"selected":""}>${escapeHtml(u.name||u.username||String(u.no))}</option>`).join("")}</select></label>
      </div>
      <div class="heRowLbl">الاسم تفصيلي عربي</div>
      <div class="heRow he4">
        <input class="inp" id="heNameAr1" value="${escapeHtml(e.nameAr1||"")}" placeholder="الأول">
        <input class="inp" id="heNameAr2" value="${escapeHtml(e.nameAr2||"")}" placeholder="الثاني">
        <input class="inp" id="heNameAr3" value="${escapeHtml(e.nameAr3||"")}" placeholder="الثالث">
        <input class="inp" id="heNameAr4" value="${escapeHtml(e.nameAr4||"")}" placeholder="الرابع">
      </div>
      <div class="heRow" style="margin-bottom:0"><label class="fld" style="flex:1"><span>اسم الموظف عربي</span><input class="inp" id="heName" value="${escapeHtml(e.name||"")}"></label></div>
    </div>
    <div class="hePhotoCol"><span style="font-size:12px;color:var(--text-dim)">صورة الموظف</span>
      <div id="hePhotoBox" style="width:120px;height:150px;border:1.5px solid var(--line-2);border-radius:10px;background:#fff;display:flex;align-items:center;justify-content:center;overflow:hidden;cursor:pointer" onclick="document.getElementById('hePhotoFile').click()">${e.photo?`<img src="${escapeAttr(e.photo)}" style="width:100%;height:100%;object-fit:cover">`:'<span style="font-size:11px;color:var(--text-dim);padding:6px;text-align:center">اضغط لإضافة صورة</span>'}</div>
      <input type="file" id="hePhotoFile" accept="image/*" style="display:none" onchange="hrEmpPhoto(this)">
      <input type="hidden" id="hePhoto" value="${escapeAttr(e.photo||"")}">
      <button type="button" class="btn ghost sm" onclick="hrEmpPhotoClear()">إزالة</button>
    </div>
  </div>
  <div class="heRowLbl">الاسم تفصيلي لاتيني</div>
  <div class="heRow he4" dir="ltr">
    <input class="inp" id="heNameLat1" dir="ltr" value="${escapeHtml(e.nameLat1||"")}" placeholder="الأول">
    <input class="inp" id="heNameLat2" dir="ltr" value="${escapeHtml(e.nameLat2||"")}" placeholder="الثاني">
    <input class="inp" id="heNameLat3" dir="ltr" value="${escapeHtml(e.nameLat3||"")}" placeholder="الثالث">
    <input class="inp" id="heNameLat4" dir="ltr" value="${escapeHtml(e.nameLat4||"")}" placeholder="الرابع">
  </div>
  <div class="heRow"><label class="fld" style="flex:1"><span>اسم الموظف لاتيني</span><input class="inp" id="heNameLat" dir="ltr" value="${escapeHtml(e.nameLat||"")}"></label></div>
  <div class="heCols">
    <div class="heCol">
      <label class="fld"><span>الشركة</span><div><input class="inp" id="heCoCode" readonly style="width:64px;flex:none;text-align:center" value="${escapeAttr(_coCode)}"><input class="inp" id="heCompany" readonly value="${escapeHtml(e.company||_coName)}"></div></label>
      <label class="fld"><span>الهيكل الإداري (آخر مستوى)</span><select class="inp" id="heOrg">${_orgOpts}</select></label>
      <label class="fld"><span>الوظيفة</span><div><input class="inp" id="heJobNo" readonly style="width:64px;flex:none;text-align:center" value="${escapeAttr(e.jobNo||"")}"><select class="inp" id="heJob" onchange="hrEmpCatCode('#heJob','#heJobNo','hrJobs')">${hrEmpCatOpts("hrJobs",e.jobId,e.job)}</select></div></label>
      <label class="fld"><span>المؤهل</span><div><input class="inp" id="heQualNo" readonly style="width:64px;flex:none;text-align:center" value="${escapeAttr(e.qualNo||"")}"><select class="inp" id="heQual" onchange="hrEmpCatCode('#heQual','#heQualNo','hrQuals')">${hrEmpCatOpts("hrQuals",e.qualId,e.qual)}</select></div></label>
      <label class="fld"><span>الجنسية</span><div><input class="inp" id="heNatNo" readonly style="width:64px;flex:none;text-align:center" value="${escapeAttr(e.natNo||"")}"><select class="inp" id="heNat2" onchange="hrEmpCatCode('#heNat2','#heNatNo','hrNats')">${hrEmpCatOpts("hrNats",e.natId,e.nationality)}</select></div></label>
      <label class="fld"><span>الديانة</span><div><input class="inp" id="heRelNo" readonly style="width:64px;flex:none;text-align:center" value="${escapeAttr(e.relNo||"")}"><select class="inp" id="heRel" onchange="hrEmpCatCode('#heRel','#heRelNo','hrRels')">${hrEmpCatOpts("hrRels",e.relId,e.religion)}</select></div></label>
      <label class="fld"><span>رقم حساب الموظف</span><input class="inp" id="heEmpAcc" value="${escapeHtml(e.empAccNo||"")}"></label>
      <label class="fld"><span>المدير المباشر</span><select class="inp" id="heManager">${_empOpts(e.managerId)}</select></label>
      <label class="fld"><span>البديل</span><select class="inp" id="heSub">${_empOpts(e.subId)}</select></label>
    </div>
    <div class="heCol">
      <label class="fld"><span>سنة التخرج</span><input class="inp" id="heGradYear" type="number" step="1" min="1900" value="${e.gradYear||""}"></label>
      <label class="fld"><span>مكان المؤهل</span><input class="inp" id="heQualPlace" value="${escapeHtml(e.qualPlace||"")}"></label>
      <label class="fld"><span>النوع</span><select class="inp" id="heGender"><option value="">— اختر —</option><option value="ذكر" ${e.gender==="ذكر"?"selected":""}>ذكر</option><option value="أنثى" ${e.gender==="أنثى"?"selected":""}>أنثى</option></select></label>
    </div>
  </div>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin-top:10px">
    <label class="fld"><span>تاريخ التعيين</span><input class="inp" id="heHire" type="date" value="${e.hireDate||today()}"></label>
    <label class="fld"><span>تاريخ ترك الخدمة (إن وُجد)</span><input class="inp" id="heTerm" type="date" value="${e.termDate||""}"></label>
    <label class="fld"><span>الرقم القومي</span><input class="inp" id="heNat" value="${escapeHtml(e.nationalId||"")}"></label>
    <label class="fld"><span>فترة العمل</span><select class="inp" id="heWorkPeriod">${(()=>{
      /* auto-select: لو موظف جديد (مفيش workPeriodId محفوظ)، اختار أحدث فترة مفتوحة تلقائياً */
      const peri=(state.hrPayPeriods||[]);
      let defaultId=e.workPeriodId||"";
      if(!defaultId){
        const open=peri.filter(p=>p.status!=="closed").slice().sort((a,b)=>((+b.year||0)-(+a.year||0))||((+b.no||0)-(+a.no||0)));
        if(open.length) defaultId=open[0].id;
      }
      const emptyOpt=`<option value="" ${defaultId?"":"selected"}>— اختر —</option>`;
      return emptyOpt+peri.map(p=>`<option value="${escapeAttr(p.id)}" ${defaultId===p.id?"selected":""}>${escapeHtml(String(p.no||"")+" / "+String(p.year||"")+(p.status==="closed"?" (مقفولة)":""))}</option>`).join("");
    })()}</select><small style="color:#64748b;font-size:10.5px;display:block;margin-top:3px">يُختار تلقائياً أحدث فترة مفتوحة للموظف الجديد — تقدر تغيّرها لو عايز</small></label>
  </div></div>
  <div id="heTabDocs" style="display:none">
    <div class="toolbar no-print"><button class="btn sm primary" onclick="hrEmpDocAdd()">+ إضافة وثيقة</button></div>
    <div class="card" style="overflow:auto"><table><thead><tr><th>نوع الوثيقة</th><th>رقم الوثيقة</th><th>مكان الإصدار</th><th>تاريخ الإصدار م</th><th>تاريخ الإصدار هـ</th><th>تاريخ الانتهاء م</th><th>تاريخ الانتهاء هـ</th><th></th></tr></thead><tbody id="heDocsBody"></tbody></table></div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin-top:10px">
    <label class="fld"><span>تاريخ الميلاد</span><input class="inp" id="heBirthDate" type="date" value="${e.birthDate||""}"></label>
    <label class="fld"><span>تاريخ الميلاد هـ</span><input class="inp" id="heBirthDateH" dir="ltr" value="${escapeHtml(e.birthDateH||"")}" placeholder="1411-06-14"></label>
    <label class="fld"><span>سنة الميلاد</span><input class="inp" id="heBirthYear" type="number" step="1" min="1900" value="${e.birthYear||""}"></label>
    <label class="fld"><span>مكان الميلاد</span><input class="inp" id="heBirthPlace" value="${escapeHtml(e.birthPlace||"")}"></label>
    <label class="fld"><span>الحالة الاجتماعية</span><select class="inp" id="heMarital"><option value="">— اختر —</option>${["أعزب","متزوج","أخرى"].map(m=>`<option ${e.maritalStatus===m?"selected":""}>${m}</option>`).join("")}</select></label>
    <label class="fld"><span>عدد الأطفال</span><input class="inp" id="heChildren" type="number" step="1" min="0" value="${e.children||""}"></label>
    <label class="fld"><span>تواجد الموظف</span><input class="inp" id="hePresence" value="${escapeHtml(e.presence||"")}"></label>
    <label class="fld"><span>بموقع العمل</span><input class="inp" id="heWorkSite" value="${escapeHtml(e.workSite||"")}"></label>
    <label class="fld"><span>الهوية</span><input class="inp" id="heIdType" value="${escapeHtml(e.idType||"")}"></label>
    <label class="fld"><span>معاق</span><select class="inp" id="heDisabled"><option value="">— اختر —</option>${["غير معاق","معاق"].map(m=>`<option ${e.disabled===m?"selected":""}>${m}</option>`).join("")}</select></label>
    <label class="fld"><span>نسبة سلفة الموظف %</span><input class="inp" id="heAdvPct" type="number" step="any" min="0" value="${e.advPct||""}"></label>
  </div></div>
  <div id="heTabOther" style="display:none">
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px">
    <label class="fld"><span>العنوان الحالي</span><input class="inp" id="heAddrCur" value="${escapeHtml(e.addrCur||"")}"></label>
    <label class="fld"><span>العنوان الدائم</span><input class="inp" id="heAddrPerm" value="${escapeHtml(e.addrPerm||"")}"></label>
    <label class="fld"><span>المحافظة</span><select class="inp" id="heGov">${hrEmpCatOpts("hrGovs",e.govId,e.gov)}</select></label>
    <label class="fld"><span>المدينة</span><select class="inp" id="heCity">${hrEmpCatOpts("hrCities",e.cityId,e.city)}</select></label>
    <label class="fld"><span>فئة الموظف</span><select class="inp" id="heEmpCat">${hrEmpCatOpts("hrEmpCats",e.empCatId,"")}</select></label>
    <label class="fld"><span>حالة الموظف</span><select class="inp" id="heEmpStatus">${hrEmpCatOpts("hrEmpStatus",e.empStatusId,"")}</select></label>
    <label class="fld"><span>تصنيف المؤهل</span><select class="inp" id="heQualClass">${hrEmpCatOpts("hrQualClass",e.qualClassId,"")}</select></label>
    <label class="fld"><span>مكتب التأمينات</span><select class="inp" id="heInsOffice">${hrEmpCatOpts("hrInsOffices",e.insOfficeId,"")}</select></label>
    <label class="fld"><span>الجهة العلاجية</span><select class="inp" id="heMedProv">${hrEmpCatOpts("hrMedProv",e.medProvId,"")}</select></label>
    <label class="fld"><span>البنك</span><input class="inp" id="heBank" list="heBankList" value="${escapeHtml(e.bank||"")}"><datalist id="heBankList">${(state.banks||[]).map(b=>`<option value="${escapeAttr(b.name||"")}"></option>`).join("")}</datalist></label>
    <label class="fld"><span>رقم حساب الموظف بالبنك</span><input class="inp" id="heBankAcc" dir="ltr" value="${escapeHtml(e.bankAccNo||"")}"></label>
    <label class="fld"><span>كود الموظف بالبنك</span><input class="inp" id="heBankCode" dir="ltr" value="${escapeHtml(e.bankCode||"")}"></label>
    <label class="fld"><span>الصندوق</span><input class="inp" id="heFund" value="${escapeHtml(e.fund||"")}"></label>
    <label class="fld"><span>رقم الهاتف</span><input class="inp" id="hePhone" dir="ltr" value="${escapeHtml(e.phone||"")}"></label>
    <label class="fld"><span>الموبايل</span><input class="inp" id="heMobile" dir="ltr" value="${escapeHtml(e.mobile||"")}"></label>
    <label class="fld"><span>الخبرات السابقة</span><input class="inp" id="hePrevExp" value="${escapeHtml(e.prevExp||"")}"></label>
    <label class="fld"><span>اللغة الأجنبية التي يجيدها</span><input class="inp" id="heLang" value="${escapeHtml(e.lang||"")}"></label>
    <label class="fld"><span>رقم التأمين الاجتماعي</span><input class="inp" id="heInsNo" dir="ltr" value="${escapeHtml(e.insNo||"")}"></label>
    <label class="fld"><span>أجر التأمينات</span><input class="inp" id="heInsSal" type="number" step="any" min="0" value="${e.insSalary||0}"></label>
    <label class="fld"><span>التأمين الصحي</span><input class="inp" id="heInsHealth" value="${escapeHtml(e.insHealth||"")}"></label>
    <label class="fld"><span>تأمين طبي خاص</span><input class="inp" id="heMedPriv" value="${escapeHtml(e.medPriv||"")}"></label>
    <label class="fld"><span>رقم بوليصة التأمين</span><input class="inp" id="heInsPolicy" dir="ltr" value="${escapeHtml(e.insPolicy||"")}"></label>
    <label class="fld"><span>رقم كارت التأمين الطبي</span><input class="inp" id="heMedCard" dir="ltr" value="${escapeHtml(e.medCard||"")}"></label>
    <label class="fld"><span>تاريخ بداية التأمين الطبي</span><input class="inp" id="heMedStart" type="date" value="${e.medStart||""}"></label>
    <label class="fld"><span>رقم الحافلة</span><input class="inp" id="heBus" dir="ltr" value="${escapeHtml(e.busNo||"")}"></label>
    <label class="fld"><span>تاريخ بدايته م</span><input class="inp" id="heLeaveStartG" type="date" value="${e.leaveStartG||""}"></label>
    <label class="fld"><span>تاريخ بدايته هـ</span><input class="inp" id="heLeaveStartH" value="${escapeHtml(e.leaveStartH||"")}"></label>
    <label class="fld"><span>تاريخ نهايته م</span><input class="inp" id="heLeaveEndG" type="date" value="${e.leaveEndG||""}"></label>
    <label class="fld"><span>تاريخ نهايته هـ</span><input class="inp" id="heLeaveEndH" value="${escapeHtml(e.leaveEndH||"")}"></label>
    <label class="fld"><span>درجة الإجازة</span><input class="inp" id="heLeaveGrade" value="${escapeHtml(e.leaveGrade||"")}"></label>
    <label class="fld"><span>رصيد الإجازة السنوي (يوم)</span><input class="inp" id="heLeaveDays" type="number" step="any" min="0" placeholder="21" value="${e.annualLeaveDays||""}"></label>
    <label class="fld" style="grid-column:1/-1"><span>ملاحظات</span><input class="inp" id="heNotes" value="${escapeHtml(e.notes||"")}"></label>
  </div></div>
  <div id="heTabRel" style="display:none"><div class="card" style="padding:16px;color:var(--text-dim)">محتوى تابة «المرافقين» غير ظاهر في الصور المرسلة — سيُضاف بعد تأكيد المستخدم للحقول المطلوبة فيه.</div></div>
  <div id="heTabContract" style="display:none"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px">
    <label class="fld"><span>رقم العقد</span><input class="inp" id="heCtNo" dir="ltr" value="${escapeHtml(e.ctNo||"")}"></label>
    <label class="fld"><span>نوع العقد</span><select class="inp" id="heCtType">${[["","— اختر —"],["fixed","محدد المدة"],["open","غير محدد المدة"],["probation","تحت التجربة"],["seasonal","موسمي / مؤقت"],["parttime","جزئي"]].map(o=>`<option value="${o[0]}" ${(e.ctType||"")===o[0]?"selected":""}>${o[1]}</option>`).join("")}</select></label>
    <label class="fld"><span>بداية العقد</span><input class="inp" id="heCtStart" type="date" value="${e.ctStart||""}"></label>
    <label class="fld"><span>نهاية العقد</span><input class="inp" id="heCtEnd" type="date" value="${e.ctEnd||""}"></label>
    <label class="fld"><span>نهاية فترة التجربة</span><input class="inp" id="heCtProb" type="date" value="${e.ctProbEnd||""}"></label>
    <label class="fld"><span>مدة الإخطار (يوم)</span><input class="inp" id="heCtNotice" type="number" min="0" step="1" placeholder="30" value="${escapeHtml(String(e.ctNotice||""))}"></label>
    <label class="fld" style="display:flex;align-items:center;gap:6px;flex-direction:row"><input type="checkbox" id="heCtRenew" ${e.ctAutoRenew?"checked":""}><span>تجديد تلقائي</span></label>
    <label class="fld" style="grid-column:1/-1"><span>ملاحظات العقد</span><input class="inp" id="heCtNotes" value="${escapeHtml(e.ctNotes||"")}"></label>
  </div></div>`,()=>{ return hrSaveEmp(e.id)?undefined:false; });
  if(!id){ const _c0=e.code; setTimeout(()=>{ try{ hrEmpCodeFromServer(_c0); }catch(_){ } },0); }
  const _m=document.querySelector("#modalBackdrop .modal"); if(_m){ _m.classList.add("he-modal"); }
  hrEmpTab("base"); hrEmpDocsRender();
}
function hrEmpTab(w){
  ["base","docs","other","rel","contract"].forEach((k,i)=>{ const p=document.getElementById("heTab"+k.charAt(0).toUpperCase()+k.slice(1)); if(p) p.style.display=k===w?"":"none"; const b=document.getElementById("heTb"+(i+1)); if(b) b.className="btn sm "+(k===w?"primary":"ghost"); });
}
function hrEmpDocsRender(){
  const tb=document.getElementById("heDocsBody"); if(!tb) return;
  const docs=state.hrDocs||[];
  tb.innerHTML=(window._hrEmpDocs||[]).map((d,i)=>{
    const found=d.docId&&docs.some(x=>x.id===d.docId);
    return `<tr><td style="min-width:210px"><select class="inp" style="width:100%" onchange="hrEmpDocSet(${i},'docId',this.value)">
      <option value="">— اختر —</option>
      ${d.docId&&!found?`<option value="${escapeAttr(d.docId)}" selected>${escapeHtml((d.docNo?d.docNo+" — ":"")+(d.docName||d.docId))} (غير موجودة بالقائمة)</option>`:""}
      ${docs.map(x=>`<option value="${escapeAttr(x.id)}" ${x.id===d.docId?"selected":""}>${escapeHtml((x.no||"")+" — "+(x.name||""))}</option>`).join("")}
    </select><div style="font-size:11px;color:var(--text-dim);margin-top:2px">${escapeHtml(d.docName||"")}</div></td>
    <td><input class="inp" dir="ltr" style="min-width:110px" value="${escapeAttr(d.num||"")}" onchange="hrEmpDocSet(${i},'num',this.value)"></td>
    <td><input class="inp" style="min-width:120px" value="${escapeAttr(d.issuePlace||"")}" onchange="hrEmpDocSet(${i},'issuePlace',this.value)"></td>
    <td><input class="inp" type="date" style="min-width:140px" value="${escapeAttr(d.issueDateG||"")}" onchange="hrEmpDocSet(${i},'issueDateG',this.value)"></td>
    <td><input class="inp" style="min-width:120px" value="${escapeAttr(d.issueDateH||"")}" onchange="hrEmpDocSet(${i},'issueDateH',this.value)"></td>
    <td><input class="inp" type="date" style="min-width:140px" value="${escapeAttr(d.expiryDateG||"")}" onchange="hrEmpDocSet(${i},'expiryDateG',this.value)"></td>
    <td><input class="inp" style="min-width:120px" value="${escapeAttr(d.expiryDateH||"")}" onchange="hrEmpDocSet(${i},'expiryDateH',this.value)"></td>
    <td class="no-print"><button class="btn ghost sm" onclick="hrEmpDocDel(${i})">حذف</button></td></tr>`;
  }).join("")||'<tr><td colspan="8">لا توجد وثائق — اضغط «إضافة وثيقة»</td></tr>';
}
function hrEmpDocAdd(){ window._hrEmpDocs.push({docId:"",docNo:"",docName:"",num:"",issuePlace:"",issueDateG:"",issueDateH:"",expiryDateG:"",expiryDateH:""}); hrEmpDocsRender(); }
function hrEmpDocDel(i){ window._hrEmpDocs.splice(i,1); hrEmpDocsRender(); }
function hrEmpDocSet(i,f,v){
  const row=window._hrEmpDocs[i]; if(!row) return;
  if(f==="docId"){ const d=(state.hrDocs||[]).find(x=>x.id===v); row.docId=v; row.docNo=d?d.no||"":""; row.docName=d?d.name||"":""; }
  else row[f]=v;
}
function hrSaveEmp(id){
  const _act=(state.hrEmployees||[]).some(x=>x.id===id)?"edit":"add";
  if(!can("hrEmployees",_act)){ toast("لا تملك صلاحية "+(_act==="edit"?"التعديل":"الإضافة"),true); return false; }
  const v=s=>{ const el=document.querySelector(s); return el?el.value.trim():""; };
  const d={id,code:v("#heCode"),name:v("#heName"),
    photo:v("#hePhoto"),
    nameLat:v("#heNameLat"),nameAr1:v("#heNameAr1"),nameAr2:v("#heNameAr2"),nameAr3:v("#heNameAr3"),nameAr4:v("#heNameAr4"),nameLat1:v("#heNameLat1"),nameLat2:v("#heNameLat2"),nameLat3:v("#heNameLat3"),nameLat4:v("#heNameLat4"),stopOvertime:!!(document.querySelector("#heStopOt")||{}).checked,userNo:v("#heUserNo"),costCenterId:v("#heCostCenter"),deductIns:(()=>{const x=document.querySelector("#heDedIns");return x?!!x.checked:true;})(),deductTax:(()=>{const x=document.querySelector("#heDedTax");return x?!!x.checked:true;})(),
    company:v("#heCompany"),
    nationalId:v("#heNat"),insNo:v("#heInsNo"),
    insSalary:+v("#heInsSal")||0,phone:v("#hePhone"),mobile:v("#heMobile"),
    hireDate:v("#heHire"),termDate:v("#heTerm"),
    qualPlace:v("#heQualPlace"),gradYear:v("#heGradYear"),gender:v("#heGender"),empAccNo:v("#heEmpAcc"),
    birthDate:v("#heBirthDate"),birthDateH:v("#heBirthDateH"),birthYear:v("#heBirthYear"),birthPlace:v("#heBirthPlace"),maritalStatus:v("#heMarital"),
    children:v("#heChildren"),presence:v("#hePresence"),workSite:v("#heWorkSite"),idType:v("#heIdType"),disabled:v("#heDisabled"),advPct:v("#heAdvPct"),
    addrCur:v("#heAddrCur"),addrPerm:v("#heAddrPerm"),
    bank:v("#heBank"),bankAccNo:v("#heBankAcc"),bankCode:v("#heBankCode"),fund:v("#heFund"),
    prevExp:v("#hePrevExp"),lang:v("#heLang"),insHealth:v("#heInsHealth"),medPriv:v("#heMedPriv"),insPolicy:v("#heInsPolicy"),
    medCard:v("#heMedCard"),medStart:v("#heMedStart"),busNo:v("#heBus"),
    leaveStartG:v("#heLeaveStartG"),leaveStartH:v("#heLeaveStartH"),leaveEndG:v("#heLeaveEndG"),leaveEndH:v("#heLeaveEndH"),leaveGrade:v("#heLeaveGrade"),annualLeaveDays:(+v("#heLeaveDays")>0?+v("#heLeaveDays"):""),
    notes:v("#heNotes"),
    ctNo:v("#heCtNo"),ctType:v("#heCtType"),ctStart:v("#heCtStart"),ctEnd:v("#heCtEnd"),ctProbEnd:v("#heCtProb"),ctNotice:v("#heCtNotice"),ctAutoRenew:!!(document.querySelector("#heCtRenew")||{}).checked,ctNotes:v("#heCtNotes")};
  const _cat=(selId,key)=>{ const val=v(selId); if(val==="__legacy") return null; const c=(state[key]||[]).find(x=>x.id===val); return c?{id:c.id,no:c.no||"",name:c.name||""}:{id:"",no:"",name:""}; };
  { const g=_cat("#heGov","hrGovs"); if(g){ d.govId=g.id; d.gov=g.name; } const c=_cat("#heCity","hrCities"); if(c){ d.cityId=c.id; d.city=c.name; }
    [["#heEmpCat","hrEmpCats","empCat"],["#heEmpStatus","hrEmpStatus","empStatus"],["#heQualClass","hrQualClass","qualClass"],["#heInsOffice","hrInsOffices","insOffice"],["#heMedProv","hrMedProv","medProv"]].forEach(([sel,key,f])=>{ const r=_cat(sel,key); if(r){ d[f+"Id"]=r.id; d[f+"No"]=r.no; d[f+"Name"]=r.name; } }); }
  const jc=_cat("#heJob","hrJobs"); if(jc){ d.jobId=jc.id; d.jobNo=jc.no; d.jobName=jc.name; d.job=jc.name; }
  const qc=_cat("#heQual","hrQuals"); if(qc){ d.qualId=qc.id; d.qualNo=qc.no; d.qualName=qc.name; }
  const nc=_cat("#heNat2","hrNats"); if(nc){ d.natId=nc.id; d.natNo=nc.no; d.natName=nc.name; }
  const rc=_cat("#heRel","hrRels"); if(rc){ d.relId=rc.id; d.relNo=rc.no; d.relName=rc.name; }
  const _orgId=v("#heOrg"); if(_orgId){ let _lv=[]; try{ _lv=hrOrgLeaves(); }catch(_){ } const o=_lv.find(l=>String(l.id)===_orgId); d.orgId=_orgId; d.orgName=o?o.path:""; } else { d.orgId=""; d.orgName=""; }
  const _wp=v("#heWorkPeriod"); if(_wp){ const _p=(state.hrPayPeriods||[]).find(p=>p.id===_wp); d.workPeriodId=_wp; d.workPeriodName=_p?(String(_p.no||"")+" / "+String(_p.year||"")):""; } else { d.workPeriodId=""; d.workPeriodName=""; }
  const _mgr=v("#heManager"), _sub=v("#heSub");
  d.managerId=_mgr; d.managerName=_mgr?hrEmpName(_mgr):""; d.subId=_sub; d.subName=_sub?hrEmpName(_sub):"";
  const docs=(window._hrEmpDocs||[]);
  if(docs.some(x=>!x.docId)){ toast("اختر نوع الوثيقة في كل سطر أو احذف السطر",true); return false; }
  const _ids=docs.map(x=>x.docId); if(new Set(_ids).size!==_ids.length){ toast("لا تكرر نفس الوثيقة للموظف الواحد",true); return false; }
  d.docs=docs.map(x=>({docId:x.docId,docNo:x.docNo||"",docName:x.docName||"",num:x.num||"",issuePlace:x.issuePlace||"",issueDateG:x.issueDateG||"",issueDateH:x.issueDateH||"",expiryDateG:x.expiryDateG||"",expiryDateH:x.expiryDateH||""}));
  if(!d.name){ toast("اسم الموظف مطلوب",true); return false; }
  if(d.advPct!==""&&!(+d.advPct>=0&&+d.advPct<=100)){ toast("نسبة السلفة لازم تكون بين 0 و100",true); return false; }
  if(d.ctStart&&d.ctEnd&&d.ctEnd<d.ctStart){ toast("تاريخ نهاية العقد قبل بدايته",true); return false; }
  if(d.ctStart&&d.ctProbEnd&&d.ctProbEnd<d.ctStart){ toast("نهاية فترة التجربة قبل بداية العقد",true); return false; }
  if(d.ctType==="fixed"&&d.ctStart&&!d.ctEnd){ toast("العقد محدد المدة — حدد تاريخ النهاية",true); return false; }
  if(!d.code){ toast("رقم الموظف مطلوب",true); return false; }
  /* تكرار الكود / الرقم القومي / رقم التأمينات: بنفحص بس لو الحقل جديد أو اتغيّر، عشان بيانات قديمة فيها تكرار ما تمنعش تعديل باقي بيانات الموظف */
  { const _prev=(state.hrEmployees||[]).find(x=>x.id===id)||null;
    const _chg=f=>!_prev||String(_prev[f]||"").trim()!==String(d[f]||"").trim();
    const _u=x=>String(x||"").trim().toUpperCase();
    const _others=(state.hrEmployees||[]).filter(x=>x.id!==id);
    if(_chg("code")&&_others.some(x=>_u(x.code)===_u(d.code))){ toast("رقم الموظف «"+d.code+"» مستخدم لموظف آخر — الرقم التالي المتاح: "+hrNextEmpCode(),true); return false; }
    if(d.nationalId){
      const _natTxt=d.natName||(_prev&&(_prev.natName||_prev.nationality))||"";
      const _egy=!_natTxt||/مصر/.test(_natTxt);
      const _touch=_chg("nationalId")||_chg("birthDate")||_chg("gender");
      if(_egy&&_touch){
        const c=hrNatIdCheck(d.nationalId);
        if(!c.ok){ toast(c.msg+(_natTxt?"":" (لو الموظف غير مصري اختر جنسيته أولًا)"),true); return false; }
        d.nationalId=c.digits;
        if(d.birthDate&&d.birthDate!==c.birth){ toast("تاريخ الميلاد ("+d.birthDate+") لا يطابق الرقم القومي ("+c.birth+")",true); return false; }
        if(d.gender&&((d.gender==="ذكر")!==c.male)){ toast("النوع لا يطابق الرقم القومي (الرقم الثالث عشر ده "+(c.male?"ذكر":"أنثى")+")",true); return false; }
        /* لو الحقول فاضية نستخرج تاريخ الميلاد والنوع والمحافظة من الرقم القومي بدل الاكتفاء بالتحقق. */
        if(!d.birthDate) d.birthDate=c.birth;
        if(!d.gender) d.gender=c.male?"ذكر":"أنثى";
        if(!d.govId){
          const _govCode=c.digits.slice(7,9);
          const _gov=(state.hrGovs||[]).find(x=>String(x.no||"").trim().padStart(2,"0")===_govCode);
          if(_gov){ d.govId=_gov.id; d.gov=_gov.name||""; }
        }
      }
      if(_chg("nationalId")&&_others.some(x=>hrDigits(x.nationalId)&&hrDigits(x.nationalId)===hrDigits(d.nationalId))){ toast("الرقم القومي ده مسجّل لموظف آخر",true); return false; }
    }
    if(d.insNo&&_chg("insNo")&&_others.some(x=>_u(x.insNo)&&_u(x.insNo)===_u(d.insNo))){ toast("رقم التأمين الاجتماعي ده مسجّل لموظف آخر",true); return false; }
  }
  if(!d.hireDate||isNaN(new Date(d.hireDate).getTime())){ toast("تاريخ التعيين غير صحيح",true); return false; }
  if(d.termDate&&(isNaN(new Date(d.termDate).getTime())||d.termDate<d.hireDate)){ toast("تاريخ ترك الخدمة غير صحيح أو قبل تاريخ التعيين",true); return false; }
  if(!(d.insSalary>=0)){ toast("أجر التأمينات لا يكون سالبًا",true); return false; }
  const i=(state.hrEmployees||[]).findIndex(x=>x.id===id);
  let rec;
  if(i>=0){ state.hrEmployees[i]={...state.hrEmployees[i],...d}; rec=state.hrEmployees[i]; } else { rec={...d,salaryItems:[]}; state.hrEmployees.push(rec); }
  saveState(); igSyncPushBg("hrEmployees",rec); hrAudit(i>=0?"emp_edit":"emp_add",(i>=0?"تعديل موظف ":"إضافة موظف ")+d.code+" — "+d.name); toast("تم حفظ الموظف"); go("hrEmployees"); return true;
}
let hrSalaryEmp="";
function viewHrSalaryItems(){
  const emps=state.hrEmployees||[]; if(!hrSalaryEmp&&emps.length) hrSalaryEmp=emps[0].id;
  const e=hrEmp(hrSalaryEmp);
  return `<h2>بنود الراتب لكل موظف</h2>${hrLocalNote()}
  <div class="toolbar no-print"><label class="fld" style="min-width:220px"><span>الموظف</span><select class="inp" onchange="hrSalaryEmp=this.value;document.getElementById('content').innerHTML=viewHrSalaryItems()">${emps.map(x=>`<option value="${x.id}" ${x.id===hrSalaryEmp?"selected":""}>${escapeHtml(x.name)}</option>`).join("")}</select></label>
  ${e?`<button class="btn primary" onclick="hrItemForm()">+ بند راتب</button>`:""}</div>
  ${e?`<div class="card"><table><thead><tr><th>البند</th><th>النوع</th><th>القيمة</th><th>ثابت شهريًا</th><th></th></tr></thead><tbody>
  ${(e.salaryItems||[]).map((it,i)=>`<tr><td>${escapeHtml(it.name)}</td><td>${it.kind==="ded"?"استقطاع":"استحقاق"}</td><td class="num">${fmt(it.value)}</td><td>${it.fixed?"نعم":"لا"}</td>
  <td class="no-print"><button class="btn ghost sm" onclick="hrDelItem(${i})">حذف</button></td></tr>`).join("")||'<tr><td colspan="5">لا توجد بنود — تُضاف من قرار التعيين أو يدويًا</td></tr>'}
  </tbody></table></div>`:'<div class="card" style="padding:16px">أضف موظفًا أولًا من شاشة بيانات الموظفين</div>'}`;
}
/* حفظ بنود الراتب بمسار مستقل: لا نرسل سجل الموظف كاملًا ولا نستخدم صلاحية hrEmployees.edit.
   يعتمد على RPC ig_hr_update_salary_items مع updated_at المتوقع لمنع الكتابة فوق تعديل مستخدم آخر. */
async function hrSalaryItemsRpc(e,action,item,itemIndex){
  if(!e||!e.serverId) throw new Error("بيانات الموظف لم تُزامَن مع السيرفر بعد. افتح شاشة الموظفين وانتظر اكتمال المزامنة ثم أعد المحاولة.");
  if(!e._srvUpdatedAt) throw new Error("لا توجد نسخة سيرفر مؤكدة للموظف. حدّث بيانات الموظفين أولًا ثم أعد المحاولة.");
  const r=await sb.rpc("ig_hr_update_salary_items",{
    p_employee_id:e.serverId,
    p_action:action,
    p_item:item||null,
    p_item_index:Number.isInteger(itemIndex)?itemIndex:null,
    p_expected_updated_at:e._srvUpdatedAt
  });
  if(r.error){
    const msg=String(r.error.message||r.error.details||"تعذر حفظ بنود الراتب");
    if(/ig_hr_update_salary_items|function .* does not exist|schema cache/i.test(msg)) throw new Error("مسار حفظ بنود الراتب غير مثبت في Supabase بعد. لا توجد تغييرات محفوظة؛ ثبّت سكريبت بنود الراتب النهائي أولًا.");
    if(r.error.code==="P0001"&&/IG_CONFLICT/.test(msg)) throw new Error("بيانات الموظف اتعدّلت من مستخدم آخر. حدّث الشاشة وراجع البنود قبل إعادة المحاولة.");
    throw new Error(msg);
  }
  const d=r.data||{};
  if(!Array.isArray(d.salaryItems)||!d.updated_at) throw new Error("السيرفر لم يرجع نسخة بنود الراتب المحدثة؛ لم يتم اعتماد التغيير محليًا.");
  e.salaryItems=d.salaryItems;
  e._srvUpdatedAt=d.updated_at;
  delete e._dirty;
  hrPendDrop("hrEmployees",e.id);
  saveState();
  return d.salaryItems;
}
function hrItemForm(){
  const e=hrEmp(hrSalaryEmp); if(!e) return;
  openModal("بند راتب — "+e.name,`
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px">
    <label class="fld"><span>البند</span><input class="inp" id="hiName" placeholder="أساسي / سكن / انتقال / خصم تأمينات"></label>
    <label class="fld"><span>النوع</span><select class="inp" id="hiKind"><option value="earn">استحقاق</option><option value="ded">استقطاع</option></select></label>
    <label class="fld"><span>القيمة</span><input class="inp" id="hiVal" type="number" step="any" min="0" value="0"></label>
    <label class="fld"><span>ثابت شهريًا</span><select class="inp" id="hiFixed"><option value="1">نعم</option><option value="0">لا</option></select></label>
  </div>`,()=>{
    if(!can("hrSalaryItems","add")){ toast("لا تملك صلاحية الإضافة",true); return false; }
    const name=document.querySelector("#hiName").value.trim(),val=+document.querySelector("#hiVal").value||0;
    if(!name){ toast("اسم البند مطلوب",true); return false; }
    if(!(val>=0)){ toast("القيمة لا تكون سالبة",true); return false; }
    const item={id:"si_"+Date.now().toString(36)+"_"+Math.random().toString(36).slice(2,9),name,kind:document.querySelector("#hiKind").value,value:val,fixed:document.querySelector("#hiFixed").value==="1"};
    const okBtn=document.querySelector("#modalBackdrop .mfoot .btn"); if(okBtn){okBtn.disabled=true;okBtn.textContent="جارٍ الحفظ…";}
    hrSalaryItemsRpc(e,"add",item,null).then(()=>{
      hrAudit("salary_item_add","إضافة بند راتب «"+name+"» للموظف "+(e.code||"")+" — "+e.name);
      toast("تم حفظ بند الراتب على السيرفر"); closeModal(); go("hrSalaryItems");
    }).catch(err=>{ if(okBtn){okBtn.disabled=false;okBtn.textContent="حفظ";} toast("لم يتم حفظ بند الراتب — "+(err.message||err),true); });
    return false;
  });
}
async function hrDelItem(i){
  const e=hrEmp(hrSalaryEmp); if(!e||!can("hrSalaryItems","delete")){ toast("لا تملك صلاحية الحذف",true); return; }
  const it=(e.salaryItems||[])[i]; if(!it) return;
  if(!await askConfirm("حذف بند الراتب «"+(it.name||"")+"» من الموظف «"+e.name+"»؟",{ok:"حذف",danger:true})) return;
  try{
    await hrSalaryItemsRpc(e,"delete",null,i);
    hrAudit("salary_item_del","حذف بند راتب «"+(it.name||"")+"» من الموظف "+(e.code||"")+" — "+e.name);
    toast("تم حذف بند الراتب من السيرفر"); go("hrSalaryItems");
  }catch(err){ toast("لم يتم حذف بند الراتب — "+(err.message||err),true); }
}
const HR_MOVE_TYPES={hrAppointments:"قرار تعيين",hrTransfers:"تنقل",hrPenalties:"جزاء",hrRewards:"مكافأة",hrLeaves:"إجازة",hrErrands:"إذن / مأمورية",hrTerminations:"إنهاء خدمة",hrSuspensions:"إيقاف موظف"};
const HR_MOVE_PAGES=Object.keys(HR_MOVE_TYPES);
/* ===== حركات شؤون الموظفين =====
   كل الحقول الجديدة (طالب الحركة / المعتمد / وقت القرار / سبب الرفض / تفاصيل التعيين والتنقل والإجازة…) بتتخزن جوّه عمود data (jsonb) في hr_moves
   زي باقي الحقول. صلاحيات إنهاء الخدمة والإيقاف تحتاج تفعيلًا متوافقًا في دوال الحماية وسياسات RLS. بنود الراتب اليدوية تحفظ عبر RPC مستقل ولا تعدّل سجل الموظف بالكامل. */
function hrUserNo(){ const u=curU(); return u&&u.no!=null?u.no:null; }
function hrUserName(){ const u=curU()||{}; return u.name||u.fullName||u.username||(u.no!=null?String(u.no):""); }
function hrDayUtc(s){ const x=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(s||"")); return x?Date.UTC(+x[1],+x[2]-1,+x[3]):NaN; }
function hrSpanDays(a,b){ const x=hrDayUtc(a), y=hrDayUtc(b); return (isNaN(x)||isNaN(y)||y<x)?0:Math.round((y-x)/864e5)+1; }
function hrMoveEnd(m){ return m.toDate||(m.page==="hrSuspensions"?"9999-12-31":(m.fromDate||m.date)); }
/* تداخل فترات (إجازة / إيقاف) لنفس الموظف مع حركات معتمدة أو بانتظار الاعتماد */
function hrRangeClash(page,empId,from,to,skipId){
  const e2=to||"9999-12-31";
  return (state.hrMoves||[]).find(m=>{ if(!m||m.page!==page||m.empId!==empId||m.id===skipId) return false; if(m.status!=="approved"&&m.status!=="pending") return false;
    const ms=m.fromDate||m.date; if(!ms) return false; const me=hrMoveEnd(m); const s=from>ms?from:ms, e=e2<me?e2:me; return s<=e; });
}
/* رصيد الإجازة السنوي: المخصّص للموظف (حقل «رصيد الإجازة السنوي» في بياناته) وإلا 21 يوم. المستهلك = الإجازات المعتمدة (+ المحجوزة بانتظار الاعتماد عند التقديم) المخصومة من الرصيد في نفس السنة */
function hrLeaveEntitle(e){ const n=+(e&&e.annualLeaveDays); return n>0?n:21; }
function hrLeaveUsed(empId,year,skipId,withPending){
  return (state.hrMoves||[]).filter(m=>m&&m.page==="hrLeaves"&&m.empId===empId&&m.id!==skipId&&m.deduct!==false&&(m.status==="approved"||(withPending&&m.status==="pending"))&&String(m.fromDate||m.date||"").slice(0,4)===String(year))
    .reduce((t,m)=>t+(+m.days||0),0);
}
function hrLeaveBalance(empId,year,skipId){ const ent=hrLeaveEntitle(hrEmp(empId)), used=hrLeaveUsed(empId,year,skipId,true); return {ent,used,left:ent-used}; }
/* أيام الإيقاف بدون راتب داخل فترة (للرواتب) */
function hrSuspDays(empId,a,b){
  let n=0; (state.hrMoves||[]).forEach(m=>{ if(!m||m.page!=="hrSuspensions"||m.empId!==empId||m.status!=="approved"||!m.unpaid) return;
    const s=m.date>a?m.date:a, e=(m.toDate&&m.toDate<b)?m.toDate:b; n+=hrSpanDays(s,e); });
  return n;
}
function hrEmpStateOn(e,d){
  d=d||today();
  if(e.termDate&&e.termDate<=d) return {k:"term",t:"منتهي الخدمة"};
  const s=(state.hrMoves||[]).find(m=>m&&m.page==="hrSuspensions"&&m.empId===e.id&&m.status==="approved"&&m.date<=d&&(!m.toDate||m.toDate>=d));
  return s?{k:"susp",t:"موقوف"}:{k:"act",t:"نشط"};
}
function hrEmpStateChip(e){
  const s=hrEmpStateOn(e);
  return s.k==="term"?`<span class="chip" style="background:#fde8e6;color:#c4382b">${s.t}</span>`:s.k==="susp"?`<span class="chip warn">${s.t}</span>`:`<span class="chip ok">${s.t}</span>`;
}
function hrMoveSummary(m){
  const p=[];
  if(m.page==="hrAppointments"){ if(m.orgName) p.push("التسكين: "+m.orgName); if((m.salaryItems||[]).length) p.push("بنود الراتب: "+m.salaryItems.map(i=>i.name+" "+fmt(i.value)+(i.kind==="ded"?" (استقطاع)":"")+(i.fixed===false?" (متغيّر)":"")).join("، ")); }
  else if(m.page==="hrTransfers"){ if(m.toOrgName) p.push("إلى هيكل: "+m.toOrgName); if(m.toJobName) p.push("الوظيفة: "+m.toJobName); if(m.toWorkSite) p.push("موقع العمل: "+m.toWorkSite); if(m.appliedInfo&&m.appliedInfo.prevOrgName) p.push("كان: "+m.appliedInfo.prevOrgName); }
  else if(m.page==="hrLeaves"){ if(m.leaveTypeName) p.push(m.leaveTypeName); if(m.fromDate) p.push(m.fromDate+" ← "+m.toDate+" ("+m.days+" يوم"+(m.deduct===false?"، لا تُخصم من الرصيد":"")+")"); }
  else if(m.page==="hrTerminations"){ if(m.exitReasonName) p.push("سبب الخروج: "+m.exitReasonName); }
  else if(m.page==="hrSuspensions"){ p.push((m.toDate?"من "+m.date+" إلى "+m.toDate:"من "+m.date+" (مفتوح)")+(m.unpaid?" · بدون راتب":" · بأجر")); }
  if(m.note) p.push(m.note);
  return p.join(" · ");
}
function hrMoveAudit(m){
  const f=iso=>iso?String(iso).replace("T"," ").slice(0,16):"";
  let h="";
  if(m.requestedByName||m.requestedBy!=null) h+=`<div>طلب: ${escapeHtml(m.requestedByName||String(m.requestedBy))}${m.requestedAt?" · "+f(m.requestedAt):""}</div>`;
  if(m.decidedAt) h+=`<div>${m.status==="rejected"?"رفض":"اعتماد"}: ${escapeHtml(m.decidedByName||String(m.decidedBy==null?"":m.decidedBy))} · ${f(m.decidedAt)}${m.selfApproved?" (مدير النظام — طلبه بنفسه)":""}</div>`;
  if(m.status==="rejected"&&m.rejectReason) h+=`<div style="color:#c4382b">سبب الرفض: ${escapeHtml(m.rejectReason)}</div>`;
  return h||"—";
}
function hrMoveChip(m){ return m.status==="approved"?'<span class="chip ok">معتمد</span>':m.status==="rejected"?'<span class="chip" style="background:#fde8e6;color:#c4382b">مرفوض</span>':'<span class="chip warn">بانتظار الاعتماد</span>'; }
function hrMoveOwn(m){ return m.requestedBy!=null&&hrUserNo()!=null&&String(m.requestedBy)===String(hrUserNo())&&!isAdmin(); }
function viewHrMovement(page){
  const t=HR_MOVE_TYPES[page]||"حركة";
  if(page==="hrApprovals"){
    const all=(state.hrMoves||[]).filter(m=>m&&HR_MOVE_PAGES.includes(m.page));
    const pend=all.filter(m=>m.status==="pending").sort((a,b)=>String(a.date).localeCompare(String(b.date)));
    const done=all.filter(m=>m.status!=="pending"&&m.decidedAt).sort((a,b)=>String(b.decidedAt).localeCompare(String(a.decidedAt))).slice(0,40);
    const canPost=can("hrApprovals","post");
    return `<h2>اعتمادات شؤون الموظفين</h2>${hrLocalNote()}
    <div class="card"><table><thead><tr><th>النوع</th><th>الموظف</th><th>التاريخ</th><th>البيان</th><th>القيمة</th><th>السجل</th><th></th></tr></thead><tbody>
    ${pend.map(m=>`<tr><td>${HR_MOVE_TYPES[m.page]||m.page}</td><td>${escapeHtml(hrEmpName(m.empId))}</td><td>${m.date}</td><td style="white-space:normal;text-align:right">${escapeHtml(hrMoveSummary(m))}</td><td>${["hrLeaves","hrSuspensions","hrTransfers"].includes(m.page)?"—":fmt(m.amount||0)}</td><td style="white-space:normal;text-align:right;font-size:12px">${hrMoveAudit(m)}</td>
    <td class="no-print">${!canPost?"":hrMoveOwn(m)?'<span class="chip warn" title="مقدّم الحركة لا يعتمدها بنفسه">طلبك — يعتمده مستخدم آخر</span>':`<button class="btn sm primary" onclick="hrMoveDecide('${m.id}','approved')">اعتماد</button> <button class="btn ghost sm" onclick="hrMoveReject('${m.id}')">رفض</button>`}</td></tr>`).join("")||'<tr><td colspan="7">لا توجد طلبات بانتظار الاعتماد</td></tr>'}
    </tbody></table></div>
    <h3 style="margin:18px 0 8px">آخر القرارات</h3>
    <div class="card"><table><thead><tr><th>النوع</th><th>الموظف</th><th>التاريخ</th><th>البيان</th><th>الحالة</th><th>السجل</th></tr></thead><tbody>
    ${done.map(m=>`<tr><td>${HR_MOVE_TYPES[m.page]||m.page}</td><td>${escapeHtml(hrEmpName(m.empId))}</td><td>${m.date}</td><td style="white-space:normal;text-align:right">${escapeHtml(hrMoveSummary(m))}</td><td>${hrMoveChip(m)}</td><td style="white-space:normal;text-align:right;font-size:12px">${hrMoveAudit(m)}</td></tr>`).join("")||'<tr><td colspan="6">لا توجد قرارات سابقة</td></tr>'}
    </tbody></table></div>`;
  }
  const rows=(state.hrMoves||[]).filter(m=>m&&m.page===page).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const showAmt=!["hrLeaves","hrSuspensions","hrTransfers"].includes(page);
  const act=m=>{
    if(m.status==="approved") return '<span class="chip" title="معتمدة وأثرها مطبّق — لا تُعدَّل ولا تُحذف">🔒 مقفولة</span>';
    let h=""; if(can(page,"edit")) h+=`<button class="btn sm" onclick="hrMoveForm('${page}','${m.id}')">تعديل</button> `; if(can(page,"delete")) h+=`<button class="btn ghost sm" onclick="hrMoveDel('${m.id}')">حذف</button>`; return h;
  };
  return `<h2>${t}</h2>${hrLocalNote()}
  <div class="toolbar no-print">${can(page,"add")?`<button class="btn primary" onclick="hrMoveForm('${page}')" ${state.hrEmployees.length?"":"disabled"}>+ ${t} جديد</button>`:""}</div>
  <div class="card"><table><thead><tr><th>الموظف</th><th>التاريخ</th><th>البيان</th>${showAmt?"<th>القيمة</th>":""}<th>الحالة</th><th>السجل</th><th></th></tr></thead><tbody>
  ${rows.map(m=>`<tr><td>${escapeHtml(hrEmpName(m.empId))}</td><td>${m.date}</td><td style="white-space:normal;text-align:right">${escapeHtml(hrMoveSummary(m))}</td>${showAmt?`<td class="num">${fmt(m.amount||0)}</td>`:""}
  <td>${hrMoveChip(m)}</td><td style="white-space:normal;text-align:right;font-size:12px">${hrMoveAudit(m)}</td><td class="no-print">${act(m)}</td></tr>`).join("")||`<tr><td colspan="${showAmt?7:6}">لا توجد حركات بعد</td></tr>`}
  </tbody></table></div>`;
}
/* بنود الراتب داخل نافذة قرار التعيين */
window._hmItems=[];
function hmItemsSync(){
  window._hmItems=[...document.querySelectorAll("#hmItems .hmi")].map(r=>({name:r.querySelector(".hmi-n").value.trim(),kind:r.querySelector(".hmi-k").value,value:+r.querySelector(".hmi-v").value||0,fixed:r.querySelector(".hmi-f").value==="1"}));
}
function hmItemsRender(){
  const box=document.getElementById("hmItems"); if(!box) return;
  box.innerHTML=(window._hmItems||[]).map((it,i)=>`<div class="hmi" style="display:grid;grid-template-columns:2fr 1fr 1fr 1fr auto;gap:6px;margin-bottom:6px"><input class="inp hmi-n" placeholder="البند (أساسي / سكن / انتقال…)" value="${escapeAttr(it.name)}"><select class="inp hmi-k"><option value="earn" ${it.kind!=="ded"?"selected":""}>استحقاق</option><option value="ded" ${it.kind==="ded"?"selected":""}>استقطاع</option></select><input class="inp hmi-v" type="number" step="any" min="0" value="${it.value||0}"><select class="inp hmi-f"><option value="1" ${it.fixed!==false?"selected":""}>ثابت</option><option value="0" ${it.fixed===false?"selected":""}>متغيّر</option></select><button type="button" class="btn ghost sm" onclick="hmItemDel(${i})">✕</button></div>`).join("")||'<div style="color:var(--text-dim);font-size:12px">لا توجد بنود — القرار هيسكّن الموظف بدون بنود راتب</div>';
}
function hmItemAdd(){ hmItemsSync(); window._hmItems.push({name:"",kind:"earn",value:0,fixed:true}); hmItemsRender(); }
function hmItemDel(i){ hmItemsSync(); window._hmItems.splice(i,1); hmItemsRender(); }
/* عرض الأيام والرصيد لحظيًا في نافذة الإجازة */
function hmLeaveCalc(){
  const box=document.getElementById("hmLeaveInfo"); if(!box) return;
  const emp=(document.querySelector("#hmEmp")||{}).value, a=(document.querySelector("#hmDate")||{}).value, b=(document.querySelector("#hmDate2")||{}).value;
  const ded=((document.querySelector("#hmDeduct")||{}).value)!=="0";
  const d=hrSpanDays(a,b); if(!d){ box.textContent="حدّد تاريخ البداية والنهاية"; return; }
  const bal=hrLeaveBalance(emp,hrLeaveKey(emp,a),window._hmEditId||"");
  box.innerHTML=`المدة: <b>${d}</b> يوم · الرصيد السنوي ${bal.ent} · المستهلك/المحجوز ${bal.used} · المتبقي <b style="color:${ded&&d>bal.left?"#c4382b":"inherit"}">${bal.left}</b>${ded&&d>bal.left?" — المدة أكبر من الرصيد":""}`;
}
async function hrMoveForm(page,id){
  const t=HR_MOVE_TYPES[page]; if(!t) return;
  const m0=id?(state.hrMoves||[]).find(x=>x.id===id&&x.page===page):null;
  if(id){
    if(!m0) return;
    if(!can(page,"edit")){ toast("لا تملك صلاحية التعديل",true); return; }
    if(m0.status==="approved"){ toast("الحركة معتمدة ومقفولة — لا يمكن تعديلها",true); return; }
  }else if(!can(page,"add")){ toast("لا تملك صلاحية الإضافة",true); return; }
  const m=m0||{};
  window._hmEditId=id||"";
  const needOrg=page==="hrAppointments"||page==="hrTransfers";
  if(needOrg&&typeof faDbLoad==="function"&&(!faData.orgs||!faData.orgs.length)){ try{ await faDbLoad(); }catch(_){ } }
  const leaves=needOrg?hrOrgLeaves():[];
  const orgOpts=sel=>`<option value="">— اختر —</option>`+leaves.map(l=>`<option value="${escapeHtml(String(l.id))}" ${String(l.id)===String(sel||"")?"selected":""}>${escapeHtml(l.code+" — "+l.path)}</option>`).join("");
  const catOpts=(key,selId)=>{ const l=state[key]||[]; return `<option value="">— اختر —</option>`+l.map(x=>`<option value="${escapeAttr(x.id)}" ${x.id===selId?"selected":""}>${escapeHtml((x.no||"")+" — "+(x.name||""))}</option>`).join(""); };
  if(page==="hrAppointments") window._hmItems=(m.salaryItems||[]).map(x=>({...x}));
  const empSel=`<label class="fld"><span>الموظف</span><select class="inp" id="hmEmp" ${page==="hrLeaves"?'onchange="hmLeaveCalc()"':""}>${(state.hrEmployees||[]).map(e=>`<option value="${e.id}" ${e.id===m.empId?"selected":""}>${escapeHtml(e.name)}</option>`).join("")}</select></label>`;
  const dLbl=page==="hrLeaves"?"من تاريخ":page==="hrTerminations"?"تاريخ آخر يوم عمل":page==="hrSuspensions"?"بداية الإيقاف":"التاريخ";
  const dAttr=page==="hrLeaves"?'onchange="hmLeaveCalc()"':"";
  const dateFld=`<label class="fld"><span>${dLbl}</span><input class="inp" id="hmDate" type="date" value="${escapeAttr(m.date||today())}" ${dAttr}></label>`;
  const noAmt=["hrLeaves","hrSuspensions","hrTransfers","hrAppointments"].includes(page);
  const amtFld=noAmt?"":`<label class="fld"><span>${page==="hrTerminations"?"مستحقات نهاية الخدمة (اختياري)":"القيمة (اختياري)"}</span><input class="inp" id="hmAmt" type="number" step="any" min="0" value="${m.amount||0}"></label>`;
  let extra="";
  if(page==="hrAppointments") extra=`<label class="fld" style="grid-column:1/-1"><span>الهيكل الإداري (آخر مستوى فقط) *</span><select class="inp" id="hmOrg">${orgOpts(m.orgId)}</select></label>
    <div style="grid-column:1/-1"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px"><b>بنود الراتب (تُضاف لبيانات الموظف عند الاعتماد)</b><button type="button" class="btn sm" onclick="hmItemAdd()">+ بند</button></div><div id="hmItems"></div></div>`;
  else if(page==="hrTransfers") extra=`<label class="fld" style="grid-column:1/-1"><span>الهيكل الإداري الجديد (آخر مستوى)</span><select class="inp" id="hmToOrg">${orgOpts(m.toOrgId)}</select></label>
    <label class="fld"><span>الوظيفة الجديدة (اختياري)</span><select class="inp" id="hmToJob">${catOpts("hrJobs",m.toJobId)}</select></label>
    <label class="fld"><span>موقع العمل الجديد (اختياري)</span><input class="inp" id="hmToSite" value="${escapeAttr(m.toWorkSite||"")}"></label>`;
  else if(page==="hrLeaves"){
    const lt=state.hrLeaveTypes||[];
    extra=`<label class="fld"><span>نوع الإجازة</span>${lt.length?`<select class="inp" id="hmLType">${catOpts("hrLeaveTypes",m.leaveTypeId)}</select>`:`<input class="inp" id="hmLTypeTxt" placeholder="مثال: سنوية / مرضية" value="${escapeAttr(m.leaveTypeName||"")}">`}</label>
    <label class="fld"><span>إلى تاريخ</span><input class="inp" id="hmDate2" type="date" value="${escapeAttr(m.toDate||"")}" onchange="hmLeaveCalc()"></label>
    <label class="fld"><span>تُخصم من الرصيد السنوي</span><select class="inp" id="hmDeduct" onchange="hmLeaveCalc()"><option value="1" ${m.deduct!==false?"selected":""}>نعم</option><option value="0" ${m.deduct===false?"selected":""}>لا (مرضية / بدون رصيد)</option></select></label>
    <label class="fld"><span>بدون مرتب (يُخصم من الراتب)</span><select class="inp" id="hmLUnpaid"><option value="0" ${m.unpaid?"":"selected"}>لا (بمرتب)</option><option value="1" ${m.unpaid?"selected":""}>نعم (بدون مرتب)</option></select></label>
    <div id="hmLeaveInfo" class="chip" style="grid-column:1/-1;display:block"></div>`;
  }else if(page==="hrTerminations") extra=`<label class="fld"><span>سبب الخروج (اختياري)</span><select class="inp" id="hmExit">${catOpts("hrExitReasons",m.exitReasonId)}</select></label>`;
  else if(page==="hrSuspensions") extra=`<label class="fld"><span>نهاية الإيقاف (اختياري — فارغ = مفتوح)</span><input class="inp" id="hmDate2" type="date" value="${escapeAttr(m.toDate||"")}"></label>
    <label class="fld"><span>الراتب أثناء الإيقاف</span><select class="inp" id="hmUnpaid"><option value="0" ${!m.unpaid?"selected":""}>بأجر</option><option value="1" ${m.unpaid?"selected":""}>بدون راتب</option></select></label>`;
  openModal((id?"تعديل ":"")+t+(id?"":" جديد"),`
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px">
    ${empSel}${dateFld}${extra}${amtFld}
    <label class="fld" style="grid-column:1/-1"><span>البيان</span><input class="inp" id="hmNote" placeholder="${page==="hrTransfers"?"سبب التنقل":page==="hrLeaves"?"ملاحظات":"التفاصيل"}" value="${escapeAttr(m.note||"")}"></label>
  </div>`,()=>{
    if(!can(page,id?"edit":"add")){ toast("لا تملك صلاحية "+(id?"التعديل":"الإضافة"),true); return false; }
    const q=s=>{ const el=document.querySelector(s); return el?String(el.value||"").trim():""; };
    const empId=q("#hmEmp"), emp=hrEmp(empId), dt=q("#hmDate");
    if(!emp){ toast("اختر الموظف",true); return false; }
    if(!dt||isNaN(new Date(dt).getTime())){ toast("التاريخ غير صحيح",true); return false; }
    if(page!=="hrTerminations"&&emp.termDate&&dt>emp.termDate){ toast("الموظف منتهي الخدمة بتاريخ "+emp.termDate+" — لا تُسجَّل له حركات بعده",true); return false; }
    const rec={page,empId,date:dt,amount:0,note:q("#hmNote")};
    if(!noAmt){ const amt=+q("#hmAmt")||0; if(!(amt>=0)){ toast("القيمة لا تكون سالبة",true); return false; } rec.amount=amt; }
    if(page==="hrAppointments"){
      const o=leaves.find(l=>String(l.id)===q("#hmOrg")); if(!o){ toast(leaves.length?"اختر الهيكل الإداري (آخر مستوى) للتسكين":"لا توجد هياكل إدارية (آخر مستوى). أضفها من «الهياكل الإدارية» أولاً",true); return false; }
      hmItemsSync(); const its=window._hmItems, seen=new Set();
      for(const it of its){ if(!it.name){ toast("اسم البند مطلوب في كل سطر أو احذف السطر",true); return false; } if(!(it.value>=0)){ toast("قيمة البند لا تكون سالبة",true); return false; } const k=it.kind+"|"+it.name; if(seen.has(k)){ toast("البند «"+it.name+"» مكرر",true); return false; } seen.add(k); }
      rec.orgId=o.id; rec.orgCode=o.code; rec.orgName=o.path; rec.salaryItems=its.map(i=>({name:i.name,kind:i.kind,value:i.value,fixed:i.fixed}));
      rec.amount=its.filter(i=>i.kind!=="ded"&&i.fixed).reduce((s,i)=>s+i.value,0);
    }else if(page==="hrTransfers"){
      const o=leaves.find(l=>String(l.id)===q("#hmToOrg")), jid=q("#hmToJob"), j=(state.hrJobs||[]).find(x=>x.id===jid), site=q("#hmToSite");
      if(!o&&!j&&!site){ toast("حدّد وجهة التنقل: هيكل إداري جديد أو وظيفة أو موقع عمل",true); return false; }
      if(o&&String(emp.orgId||"")===String(o.id)&&!j&&!site){ toast("الموظف بالفعل على نفس الهيكل الإداري",true); return false; }
      if(o){ rec.toOrgId=o.id; rec.toOrgCode=o.code; rec.toOrgName=o.path; }
      if(j){ rec.toJobId=j.id; rec.toJobNo=j.no||""; rec.toJobName=j.name||""; }
      if(site) rec.toWorkSite=site;
    }else if(page==="hrLeaves"){
      const to=q("#hmDate2");
      if(!to||isNaN(new Date(to).getTime())){ toast("تاريخ نهاية الإجازة غير صحيح",true); return false; }
      const days=hrSpanDays(dt,to); if(!days){ toast("نهاية الإجازة قبل بدايتها",true); return false; }
      if(hrLeaveKey(empId,dt)!==hrLeaveKey(empId,to)){ toast("الإجازة تعدّي نهاية سنة الإجازة — قسّمها لحركتين (واحدة لكل سنة إجازة) عشان الرصيد يتحسب صح",true); return false; }
      const lt=(state.hrLeaveTypes||[]).find(x=>x.id===q("#hmLType")); const ltName=lt?(lt.name||""):q("#hmLTypeTxt");
      if(!ltName){ toast("نوع الإجازة مطلوب",true); return false; }
      const ded=q("#hmDeduct")!=="0";
      const clash=hrRangeClash("hrLeaves",empId,dt,to,id||""); if(clash){ toast("الموظف عنده إجازة متداخلة ("+(clash.fromDate||clash.date)+" ← "+(clash.toDate||"")+")",true); return false; }
      if(ded){ const b=hrLeaveBalance(empId,hrLeaveKey(empId,dt),id||""); if(days>b.left){ toast("رصيد الإجازة غير كافٍ: المتبقي "+b.left+" يوم والمطلوب "+days,true); return false; } }
      rec.fromDate=dt; rec.toDate=to; rec.days=days; rec.leaveTypeId=lt?lt.id:""; rec.leaveTypeName=ltName; rec.deduct=ded; rec.unpaid=q("#hmLUnpaid")==="1";
    }else if(page==="hrTerminations"){
      if(emp.hireDate&&dt<emp.hireDate){ toast("تاريخ إنهاء الخدمة قبل تاريخ التعيين",true); return false; }
      if(emp.termDate&&!id){ toast("الموظف منتهي الخدمة بالفعل بتاريخ "+emp.termDate,true); return false; }
      const dup=(state.hrMoves||[]).find(x=>x&&x.page==="hrTerminations"&&x.empId===empId&&x.id!==id&&(x.status==="pending"||x.status==="approved")); if(dup){ toast("فيه حركة إنهاء خدمة لنفس الموظف "+(dup.status==="approved"?"معتمدة":"بانتظار الاعتماد"),true); return false; }
      const r=(state.hrExitReasons||[]).find(x=>x.id===q("#hmExit")); if(r){ rec.exitReasonId=r.id; rec.exitReasonNo=r.no||""; rec.exitReasonName=r.name||""; }
    }else if(page==="hrSuspensions"){
      const to=q("#hmDate2"); if(to&&(isNaN(new Date(to).getTime())||to<dt)){ toast("نهاية الإيقاف قبل بدايته",true); return false; }
      const clash=hrRangeClash("hrSuspensions",empId,dt,to||"",id||""); if(clash){ toast("الموظف عنده إيقاف متداخل ("+clash.date+(clash.toDate?" ← "+clash.toDate:" مفتوح")+")",true); return false; }
      rec.toDate=to; rec.unpaid=q("#hmUnpaid")==="1";
    }
    const nowIso=new Date().toISOString();
    let saved;
    if(id){
      saved=m0;
      ["orgId","orgCode","orgName","salaryItems","toOrgId","toOrgCode","toOrgName","toJobId","toJobNo","toJobName","toWorkSite","fromDate","toDate","days","leaveTypeId","leaveTypeName","deduct","exitReasonId","exitReasonNo","exitReasonName","unpaid"].forEach(k=>{ delete saved[k]; });
      Object.assign(saved,rec,{editedBy:hrUserNo(),editedByName:hrUserName(),editedAt:nowIso});
      if(saved.status==="rejected"){ saved.prevRejectReason=saved.rejectReason||""; saved.status="pending"; ["decidedBy","decidedByName","decidedAt","rejectReason","selfApproved"].forEach(k=>{ delete saved[k]; }); }
    }else{
      saved=Object.assign({id:"hm"+Date.now(),status:"pending",requestedBy:hrUserNo(),requestedByName:hrUserName(),requestedAt:nowIso},rec);
      state.hrMoves.push(saved);
    }
    igSyncPushBg("hrMoves",saved);
    saveState(); toast(id?"تم تعديل الحركة — بانتظار الاعتماد":"تم الحفظ — بانتظار الاعتماد"); go(page); return true; });
  if(page==="hrAppointments") hmItemsRender();
  if(page==="hrLeaves") hmLeaveCalc();
}
/* أثر الاعتماد على بيانات الموظف: بيتنفّذ مرة واحدة وقت الاعتماد، وكل التحققات قبل أي تعديل (لو فشل، الحركة تفضل بانتظار الاعتماد ومفيش حاجة اتغيّرت) */
function hrMoveApply(m){
  const e=hrEmp(m.empId); if(!e) return "الموظف غير موجود";
  if(m.page!=="hrTerminations"&&e.termDate&&m.date>e.termDate) return "الموظف منتهي الخدمة بتاريخ "+e.termDate+" — لا يمكن اعتماد حركة بعده";
  const p=m.page, info={}; let touched=false;
  if(p==="hrAppointments"&&!m.orgId) return "قرار التعيين من غير هيكل إداري — عدّله أولًا";
  if(p==="hrTransfers"&&!(m.toOrgId||m.toJobId||m.toWorkSite)) return "التنقل من غير وجهة — عدّله أولًا";
  if(p==="hrLeaves"&&m.days>0&&m.deduct!==false){ const _k=hrLeaveKey(e,m.fromDate||m.date), ent=hrLeaveEntitle(e,_k), used=hrLeaveUsed(m.empId,_k,m.id,false); if(used+m.days>ent) return "رصيد الإجازة السنوي لا يكفي: المعتمد "+used+" من "+ent+" يوم والمطلوب "+m.days; }
  if(p==="hrLeaves"&&m.fromDate){ const c=(state.hrMoves||[]).find(x=>x&&x.page==="hrLeaves"&&x.id!==m.id&&x.empId===m.empId&&x.status==="approved"&&(x.fromDate||x.date)<=m.toDate&&hrMoveEnd(x)>=m.fromDate); if(c) return "تتداخل مع إجازة معتمدة ("+(c.fromDate||c.date)+" ← "+(c.toDate||"")+")"; }
  if(p==="hrSuspensions"){ const c=(state.hrMoves||[]).find(x=>x&&x.page==="hrSuspensions"&&x.id!==m.id&&x.empId===m.empId&&x.status==="approved"&&x.date<=(m.toDate||"9999-12-31")&&hrMoveEnd(x)>=m.date); if(c) return "يتداخل مع إيقاف معتمد ("+c.date+(c.toDate?" ← "+c.toDate:" مفتوح")+")"; }
  if(p==="hrTerminations"){ if(e.hireDate&&m.date<e.hireDate) return "تاريخ إنهاء الخدمة قبل تاريخ التعيين"; if(e.termDate) return "الموظف منتهي الخدمة بالفعل بتاريخ "+e.termDate; }
  if(p==="hrAppointments"){
    e.salaryItems=e.salaryItems||[]; info.items=[];
    (m.salaryItems||[]).forEach(it=>{
      const ex=e.salaryItems.find(x=>x.name===it.name&&x.kind===it.kind);
      if(ex){ info.items.push({name:it.name,kind:it.kind,prev:ex.value,mode:"updated"}); ex.value=+it.value||0; ex.fixed=!!it.fixed; }
      else{ e.salaryItems.push({name:it.name,kind:it.kind,value:+it.value||0,fixed:!!it.fixed}); info.items.push({name:it.name,kind:it.kind,mode:"added"}); }
    });
    info.prevOrgId=e.orgId||""; info.prevOrgName=e.orgName||""; e.orgId=m.orgId; e.orgName=m.orgName||""; touched=true;
  }else if(p==="hrTransfers"){
    if(m.toOrgId){ info.prevOrgId=e.orgId||""; info.prevOrgName=e.orgName||""; e.orgId=m.toOrgId; e.orgName=m.toOrgName||""; }
    if(m.toJobId){ info.prevJobId=e.jobId||""; info.prevJobName=e.jobName||e.job||""; e.jobId=m.toJobId; e.jobNo=m.toJobNo||""; e.jobName=m.toJobName||""; e.job=m.toJobName||""; }
    if(m.toWorkSite){ info.prevWorkSite=e.workSite||""; e.workSite=m.toWorkSite; }
    touched=true;
  }else if(p==="hrTerminations"){
    info.prevTermDate=e.termDate||""; e.termDate=m.date; e.termReasonId=m.exitReasonId||""; e.termReasonName=m.exitReasonName||""; touched=true;
  }
  m.applied=true; m.appliedAt=new Date().toISOString(); m.appliedInfo=info;
  if(touched) igSyncPushBg("hrEmployees",e);
  return null;
}
function hrMoveDecide(id,st,reason){
  if(!can("hrApprovals","post")){ toast("لا تملك صلاحية الاعتماد",true); return false; }
  const m=(state.hrMoves||[]).find(x=>x.id===id); if(!m) return false;
  if(m.status!=="pending"){ toast("الحركة اتقرّر فيها قبل كده",true); go("hrApprovals"); return false; }
  if(hrMoveOwn(m)){ toast("مقدّم الحركة لا يعتمدها بنفسه",true); return false; }
  if(st==="approved"){ const err=hrMoveApply(m); if(err){ toast(err,true); return false; } }
  else if(!String(reason||"").trim()){ toast("اكتب سبب الرفض",true); return false; }
  m.status=st; m.decidedBy=hrUserNo(); m.decidedByName=hrUserName(); m.decidedAt=new Date().toISOString();
  if(m.requestedBy!=null&&String(m.requestedBy)===String(hrUserNo())) m.selfApproved=true;
  if(st==="rejected") m.rejectReason=String(reason).trim(); else delete m.rejectReason;
  saveState(); igSyncPushBg("hrMoves",m); hrAudit(st==="approved"?"move_approve":"move_reject",(st==="approved"?"اعتماد ":"رفض ")+(HR_MOVE_TYPES[m.page]||"حركة")+" للموظف "+hrEmpName(m.empId));
  toast(st==="approved"?"تم الاعتماد":"تم الرفض"); go("hrApprovals"); return true;
}
function hrMoveReject(id){
  if(!can("hrApprovals","post")){ toast("لا تملك صلاحية الاعتماد",true); return; }
  const m=(state.hrMoves||[]).find(x=>x.id===id); if(!m) return;
  if(hrMoveOwn(m)){ toast("مقدّم الحركة لا يعتمدها بنفسه",true); return; }
  openModal("رفض — "+(HR_MOVE_TYPES[m.page]||"حركة")+" ("+escapeHtml(hrEmpName(m.empId))+")",`<label class="fld"><span>سبب الرفض *</span><textarea class="inp" id="hmRejReason" rows="3" style="width:100%"></textarea></label>`,()=>{
    const r=String((document.querySelector("#hmRejReason")||{}).value||"").trim();
    if(!r){ toast("اكتب سبب الرفض",true); return false; }
    return hrMoveDecide(id,"rejected",r)===false?false:true; });
}
async function hrMoveDel(id){
  const m=(state.hrMoves||[]).find(x=>x.id===id); if(!m) return;
  const page=m.page;
  if(!can(page,"delete")){ toast("لا تملك صلاحية الحذف",true); return; }
  if(m.status==="approved"){ toast("الحركة معتمدة وأثرها مطبّق — لا يمكن حذفها",true); return; }
  if(!await askConfirm("حذف حركة "+(HR_MOVE_TYPES[page]||"")+" للموظف «"+hrEmpName(m.empId)+"»؟",{ok:"حذف",danger:true})) return;
  try{
    if(m.serverId){
      const dr=await sb.from("hr_moves").delete().eq("id",m.serverId).select(); if(dr.error) throw new Error(dr.error.message);
      if(!(dr.data||[]).length){ const chk=await sb.from("hr_moves").select("id").eq("id",m.serverId).limit(1); if(chk.error) throw new Error(chk.error.message); if((chk.data||[]).length) throw new Error("السيرفر رفض الحذف (RLS)"); }
    }
  }catch(e){ toast("لم يتم الحذف — "+((e&&e.message)||e),true); return; }
  state.hrMoves=(state.hrMoves||[]).filter(x=>x.id!==id); hrPendDrop("hrMoves",id); saveState(); hrAudit("move_del","حذف "+(HR_MOVE_TYPES[page]||"حركة")+" للموظف "+hrEmpName(m.empId)); toast("تم الحذف"); go(page);
}
/* الهيكل الإداري المشترك مع الأصول الثابتة (جدول fa_org_units): التسكين على آخر مستوى (ورقة بلا أبناء) فقط */
function hrOrgLeaves(){ const o=(typeof faData!=="undefined"&&faData.orgs)||[]; const par=new Set(o.map(x=>x.parentId).filter(Boolean)); const byId=new Map(o.map(x=>[x.id,x]));
  const path=x=>{ const a=[]; let c=x,g=0; while(c&&g++<20){ a.unshift(c.name||c.code); c=c.parentId?byId.get(c.parentId):null; } return a.join(" ‹ "); };
  return o.filter(x=>!par.has(x.id)).map(x=>({id:x.id,code:x.code,name:x.name,path:path(x)})).sort((a,b)=>String(a.code).localeCompare(String(b.code),"en",{numeric:true})); }
function viewHrAdvances(){
  return `<h2>سلف الموظفين</h2>${hrLocalNote()}${hrAdvDueWarnHtml()}
  <div class="toolbar no-print"><button class="btn primary" onclick="hrAdvRequestForm()" ${state.hrEmployees.length?"":"disabled"}>+ طلب سلفة</button> <button class="btn ghost" onclick="hrAdvFormPrint()" title="نموذج السلفة الرسمي — كل السلف في القائمة، كل سلفة في صفحة">🖨 طباعة نموذج السلف</button> ${isAdmin()?`<button class="btn ghost" onclick="hrAdvForm()" ${state.hrEmployees.length?"":"disabled"} title="للمدير فقط: تسجيل سلفة مباشرة بالطريقة القديمة (بدون دورة طلب واعتماد)">+ سلفة مباشرة (مدير)</button>`:""}</div>
  <div class="card hr-adv-card"><table class="hr-adv-tbl"><thead><tr><th>الموظف</th><th>التاريخ</th><th>المبلغ</th><th>العهدة / الخزنة / البنك</th><th>رقم السلفة</th><th>حساب السلفة</th><th>عدد الأقساط</th><th>قيمة القسط</th><th>بداية الاحتساب</th><th>نهاية السلفة</th><th>البيان</th><th>القيد</th><th></th></tr></thead><tbody>
  ${(state.hrAdvances||[]).map(a=>{
    const _inst=(a.installments||[]);
    const _n=_inst.length||a.instCount||0;
    const _amt=_inst[0]?.amount||a.instAmount||0;
    const _st=_inst[0]?.month||a.instStart||"";
    const _end=(typeof hrAdvEndDate==='function'?hrAdvEndDate(a):"")||(_inst.length?_inst[_inst.length-1].month:"");
    return `<tr><td class="c-emp" data-l="الموظف">${escapeHtml(hrEmpName(a.empId))}</td><td class="c-date" data-l="التاريخ">${a.date}</td><td class="c-amt" data-l="المبلغ">${fmt(a.amount)}</td><td class="c-src" data-l="المصدر">${escapeHtml(hrAdvSourceShort(a))}</td><td class="c-no" data-l="رقم السلفة"><b style="color:#92400e">${escapeHtml(hrAdvNoFull(a)||"—")}</b>${hrAdvTypeText(a)?`<div style="font-size:10.5px;color:#6b7280;font-weight:700">${escapeHtml(hrAdvTypeText(a))}</div>`:``}</td><td class="c-acc" data-l="حساب السلفة">${escapeHtml(a.accountName||"")}</td><td class="c-inst-n" data-l="عدد الأقساط" style="text-align:center;font-weight:800;color:#78540a">${_n||'—'}</td><td class="c-inst-amt" data-l="قيمة القسط" style="text-align:left;direction:ltr;font-weight:700">${_amt?fmt(_amt):'—'}</td><td class="c-inst-st" data-l="بداية الاحتساب" style="font-size:11.5px">${escapeHtml(_st||"—")}</td><td class="c-inst-end" data-l="نهاية السلفة" style="font-size:11.5px">${escapeHtml(_end||"—")}</td><td class="c-note" data-l="البيان">${escapeHtml(a.note||"")}</td>
  <td class="c-st" data-l="الحالة">${(()=>{const _ge=(typeof igAdvEntryOf==="function"?igAdvEntryOf(a):null);if(_ge)return igAdvEntryChip(_ge);return (a.status==="requested"?'<span class="chip warn">طلب بانتظار الاعتماد</span>':a.status==="approved"?'<span class="chip ok">معتمدة، بانتظار الصرف</span>':a.status==="rejected"?'<span class="chip" style="background:#fde8e6;color:#c4382b">مرفوضة</span>':a.status==="disbursed"?(()=>{const _e=(typeof igAdvEntryOf==="function"?igAdvEntryOf(a):null);if(_e)return igAdvEntryChip(_e);return `<span class="chip ok">${a.source==="custody"?"مصروفة من العهدة":"مصروفة"}</span>`;})():a.postedEntryNo?(()=>{const _e=(typeof igAdvEntryOf==="function"?igAdvEntryOf(a):null);return _e?igAdvEntryChip(_e):`<span class="chip ok">قيد ${escapeHtml(String(a.postedEntryNo))}</span>`;})():'<span class="chip warn">غير مُرحّل</span>');})()}</td>
  <td class="c-act no-print">${(()=>{
    let btns=`<button class="btn ghost sm" onclick="hrAdvFormPrint('${a.id}')" title="طباعة نموذج السلفة">🖨</button> `;
    if(a.status==="requested"){
      btns+=`<button class="btn sm primary" onclick="hrAdvDecide('${a.id}','approved')">اعتماد</button> <button class="btn ghost sm" onclick="hrAdvDecide('${a.id}','rejected')">رفض</button>`;
    } else if((typeof hrAdvCustodyEntryId==="function"?hrAdvCustodyEntryId(a):(a.custodyEntryId||((a.custodyEntryIds||[]).slice(-1)[0]))) && !(typeof igAdvEntryOf==="function"?igAdvEntryOf(a):null)){
      /* gz75: حركة العهدة المرتبطة لسه غير مُرحّلة — الترحيل من هنا يفتح ترحيل نفس الحركة (قيد واحد للاتنين) */
      btns+=`<button class="btn sm primary" onclick="igAdvPostCustodyLoan('${a.id}')" title="يرحّل حركة العهدة المرتبطة بالسلفة بنفس دالة ترحيل حركات العهد — قيد واحد يظهر في الشاشتين">📥 ترحيل القيد</button> `;
    } else if(!a.postedEntryNo && a.status!=="disbursed" && !a.custodyEntryId){
      /* الترحيل يعمل في النظامين (قيد المحاسبة + حركة العهدة/الخزنة) معًا من زرار واحد */
      btns+=`<button class="btn sm primary" onclick="hrAdvPostBoth('${a.id}')" title="يُنشئ حركة الصرف وقيد المحاسبة معًا">📥 ترحيل في النظامين</button>`;
    }
    btns+=hrAdvSchedBtn(a);
    return btns;
  })()}</td></tr>`;}).join("")||'<tr><td colspan="13">لا توجد سلف بعد</td></tr>'}
  </tbody></table></div>`;
}
/* دورة السلفة: طلب سلفة ← اعتماد الطلب. مفيش قيد ولا صرف تلقائي؛ الصرف الفعلي من الخزنة/العهدة وربطه بشاشة الصرف النقدي مؤجَّل بقرار المستخدم.
   السجلات القديمة (من غير حقل status) بتفضل زي ما هي وبتترحّل بزر «ترحيل القيد» القديم. */
function hrAdvSourceChoices(kind){
  const inScope=(x,keys)=>!keys||keys.has(String(x.code))||(Array.isArray(keys)&&keys.includes(String(x.code)));
  if(kind==="custody"){
    if(!(canView("custodyLedger")||isAdmin())) return [];
    const rows=((typeof custodyCache!=="undefined"&&custodyCache.accounts)||[]).filter(x=>x&&x.is_active!==false&&x.code!=null&&String(x.code).trim()!=="");
    return rows.map(x=>({code:String(x.code),name:x.owner_name||x.name||"",accountId:String(x.gl_account_id||"")}));
  }
  if(kind==="bank"){
    const keys=(typeof scopeKeys==="function")?scopeKeys("banks",curU()):null;
    return (state.banks||[]).filter(x=>x&&x.code!=null&&x.code!==""&&!(typeof chqIsSysBank==="function"&&chqIsSysBank(x))&&inScope(x,keys)).map(x=>({code:String(x.code),name:x.name||"",accountId:String(x.accountId||"")}));
  }
  const keys=(typeof scopeKeys==="function")?scopeKeys("safes",curU()):null;
  return (state.safes||[]).filter(x=>x&&x.code!=null&&x.code!==""&&inScope(x,keys)).map(x=>({code:String(x.code),name:x.name||"",accountId:String(x.accountId||"")}));
}
/* إشعار سلف: السلف المعتمدة وغير المصروفة المسحوبة من خزنة، لمن يملك إضافة في المدفوعات وخزنة السلفة ضمن نطاقه. سلف العهدة مفيش لها مستلم إشعار لحد ما يتحدد مين يصرف من العهدة (قرار مفتوح) */
/* ===== gz31: رقم السلفة من منظومة «أرقام السلف» (hrAdvTypes) — بيُقرأ لايف من الكتالوج ===== */
function hrAdvTypeOf(a){ return (state.hrAdvTypes||[]).find(t=>String(t.id)===String(a&&a.advTypeId))||null; }
function hrAdvNo(a){ const t=hrAdvTypeOf(a); return String((t&&t.no)||(a&&a.advTypeNo)||"").trim(); }
function hrAdvTypeName(a){ const t=hrAdvTypeOf(a); return String((t&&t.name)||(a&&a.advTypeName)||"").trim(); }
function hrAdvTypeText(a){ return hrAdvTypeName(a)||""; }
/* ===== gz37: إشعارات السلف في الجرس (عهدة بانتظار السحب + طلبات بانتظار الاعتماد) ===== */
function saAdvBellExtra(){
  const out={custody:[],req:[]};
  try{
    out.custody=(state.hrAdvances||[]).filter(a=>a&&a.status==="approved"&&a.source==="custody"&&hrAdvRemaining(a)>0);
    out.req=(state.hrAdvances||[]).filter(a=>a&&a.status==="requested");
  }catch(e){ }
  return out;
}
/* ===== gz36: إشعار «سلف بانتظار السحب» في شاشة العهد — السحب هو اللي بيعمل الحركة والقيد ===== */
function custodyAdvPending(){
  return (state.hrAdvances||[]).filter(a=>a&&a.status==="approved"&&a.source==="custody"&&hrAdvRemaining(a)>0);
}
function custodyAdvNoticeHtml(){
  const list=custodyAdvPending(); if(!list.length) return "";
  const canW=isAdmin()||can("payments","add");
  const head=`<div style="padding:7px 12px;background:linear-gradient(90deg,#fffaf0,#f8efd8);border-bottom:1px solid #e6d5a8;font-weight:800;color:#78540a;font-size:12.5px">🔔 سلف عهدة معتمدة بانتظار السحب — ${list.length}</div>`;
  const body=list.map(a=>`<tr style="border-bottom:1px solid #eef2f8">
      <td style="padding:6px 8px;font-weight:800;color:#92400e;white-space:nowrap">${escapeHtml(hrAdvNoFull(a)||"—")}${hrAdvTypeText(a)?`<div style="font-size:10px;color:#6b7280">${escapeHtml(hrAdvTypeText(a))}</div>`:``}</td>
      <td style="padding:6px 8px">${escapeHtml(hrEmpName(a.empId))}</td>
      <td style="padding:6px 8px;white-space:nowrap;font-weight:700">${fmt(hrAdvRemaining(a))}</td>
      <td style="padding:6px 8px">${escapeHtml(hrAdvSourceShort(a))}</td>
      <td style="padding:6px 8px;white-space:nowrap">${canW?`<button class="btn sm primary" onclick="custodyAdvWithdraw('${escapeAttr(a.id)}')">سحب من العهدة</button>`:`<span class="chip warn">محتاج صلاحية صرف</span>`}</td>
    </tr>`).join("");
  return `<div class="card" style="margin:8px 0;padding:0;overflow:auto;border:1px solid #e6d5a8">${head}
    <table class="cg-adv-notice" style="width:100%;font-size:12px;border-collapse:collapse"><thead><tr style="background:#0f2a52;color:#fff">
      <th style="padding:6px 8px;text-align:right">رقم السلفة</th><th style="padding:6px 8px;text-align:right">الموظف</th><th style="padding:6px 8px;text-align:right">المبلغ</th><th style="padding:6px 8px;text-align:right">العهدة</th><th style="padding:6px 8px;text-align:right"></th></tr></thead>
    <tbody>${body}</tbody></table>
    <div style="padding:6px 12px;font-size:11px;color:#6b7280">السحب بيعمل حركة صرف في العهدة، والقيد بيتعمل بعد كده من ترحيل الحركة في نفس الشاشة.</div></div>`;
}
function custodyAdvWithdraw(id){
  const a=(state.hrAdvances||[]).find(x=>x.id===id); if(!a) return;
  hrAdvAutoDisburse(a,{stay:true});
}
/* ===== gz35: تنبيه أقساط مستحقة من غير اعتماد رواتب (تنبيه فقط — مفيش قيد) ===== */
function hrAdvDueWarn(){
  const d=new Date(), cm=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");
  let cnt=0, amt=0; const months=new Set(), noRun=new Set();
  (state.hrAdvances||[]).forEach(a=>{
    if(!a) return;
    let base=0; try{ base=hrAdvBase(a); }catch(_){ base=+a.disbursedTotal||0; }
    if(!(base>0)) return;
    (a.installments||[]).forEach(i=>{
      if(i.deductedRun||!i.month) return;
      if(String(i.month)>cm) return;
      cnt++; amt+=+i.amount||0; months.add(String(i.month));
      const run=(state.hrPayrollRuns||[]).find(r=>String(r.month||"")===String(i.month)&&(r.status==="approved"||r.status==="posted"));
      if(!run) noRun.add(String(i.month));
    });
  });
  return {cnt, amt:Math.round(amt*100)/100, months:[...months].sort(), noRun:[...noRun].sort()};
}
function hrAdvDueWarnHtml(){
  let w={cnt:0,amt:0,months:[],noRun:[]};
  try{ w=hrAdvDueWarn(); }catch(_){ }
  if(!w.cnt) return "";
  const nrm=w.noRun.length?(" — "+w.noRun.length+" شهر من غير اعتماد رواتب ("+w.noRun.join(" ، ")+")"):"";
  return `<div class="chip warn" style="display:block;margin:8px 0;line-height:1.6">⚠️ تنبيه أقساط سلف (مش ترحيل قيود): فيه ${w.cnt} قسط مستحق بإجمالي ${fmt(w.amt)} (شهور: ${w.months.join(" ، ")})${escapeHtml(nrm)} — القسط بيتخصم مع اعتماد رواتب الشهر، ودي تنبيهات بس من غير أي قيد.</div>`;
}
/* ===== gz34: رقم النوع/مسلسل + أقساط (بداية/عدد/قيمة/انتهاء) ===== */
function hrAdvSerial(a){
  if(!a) return 0;
  const key=String(a.advTypeId||a.advTypeNo||"");
  if(!key) return 0;
  const same=(state.hrAdvances||[]).filter(x=>x&&String(x.advTypeId||x.advTypeNo||"")===key)
    .sort((x,y)=>{ const d=String(x.date||"").localeCompare(String(y.date||"")); return d||String(x.id||"").localeCompare(String(y.id||"")); });
  const i=same.findIndex(x=>x.id===a.id);
  return i<0?0:i+1;
}
function hrAdvNoFull(a){ const n=hrAdvNo(a), s2=hrAdvSerial(a); if(!n) return ""; return s2?(n+"/"+s2):n; }
function hrAdvD10(v){ return String(v||"").slice(0,10); }
function hrAdvInstStart(a){ return hrAdvD10(a&&a.instStart); }
function hrAdvInstCount(a){ const n=+(a&&a.instCount); if(n>0) return n; return Array.isArray(a&&a.installments)?a.installments.length:0; }
function hrAdvInstAmount(a){ const v=+(a&&a.instAmount); if(v>0) return v; const l=Array.isArray(a&&a.installments)?a.installments:[]; return l.length?(+l[0].amount||0):0; }
function hrAdvEndDate(a){
  const st=hrAdvInstStart(a), n=hrAdvInstCount(a);
  if(!st||!(n>0)) return "";
  const d=new Date(st+"T00:00:00"); if(isNaN(d.getTime())) return "";
  const ty=d.getFullYear(), tm=d.getMonth()+(n-1);
  const lastDay=new Date(ty,tm+1,0).getDate();
  const e=new Date(ty,tm,Math.min(d.getDate(),lastDay));
  const p2=x=>String(x).padStart(2,"0");
  return e.getFullYear()+"-"+p2(e.getMonth()+1)+"-"+p2(e.getDate());
}
function hrAdvMonthEnd(dateStr){
  const d=dateStr?new Date(dateStr+"T00:00:00"):new Date(); if(isNaN(d.getTime())) return "";
  const e=new Date(d.getFullYear(),d.getMonth()+1,0); const p2=x=>String(x).padStart(2,"0");
  return e.getFullYear()+"-"+p2(e.getMonth()+1)+"-"+p2(e.getDate());
}
/* ===== gz34: مصدر مختصر لصفوف السلف ===== */
function hrAdvSourceShort(a){
  if(!a) return "—";
  const kind=a.source==="bank"?"بنك":a.source==="custody"?"عهدة":"خزينة";
  let nm=String(a.sourceName||"").replace(/\s*\(غير مربوط بحساب\)\s*$/,"").trim();
  const code=String(a.sourceCode||"").trim();
  if(code&&nm.indexOf(code)===0) nm=nm.slice(code.length).replace(/^\s*[—–-]\s*/,"").trim();
  nm=nm.replace(new RegExp("^"+kind+"\\s*[—–-]\\s*"),"").trim();
  /* نرجّع الاسم الفعلي فقط مع تسمية صريحة لنوع المصدر لتوضيح السياق */
  if(nm) return kind+": "+nm;
  return kind;
}
/* ===== gz33: الصرف الأوتوماتيك مع الحفظ — عهدة: custody_entries / خزنة-بنك: ig_hr_disburse_advance ===== */
function hrAdvCustodyEntryId(a){ return (a&&(a.custodyEntryId||(((a.custodyEntryIds||[]).slice(-1))[0])))||""; }
function hrAdvCustodyAccountId(a){
  const ca=(state.custodyCodes||[]).find(x=>String(x.code)===String(a&&a.sourceCode))||null;
  return String((a&&a.sourceAccountId)||(ca&&ca.accountId)||"");
}
async function hrAdvAutoDisburse(a,opts){
  const o=opts||{}, amt=Math.round((+a.amount||0)*100)/100;
  if(!a||!(amt>0)) return false;
  if(a.source==="custody"){
    /* نجيب custody_accounts.id (UUID حقيقي من الـDB) باستخدام sourceCode، مش gl_account_id */
    const custRow=((typeof custodyCache!=="undefined"&&custodyCache.accounts)||[]).find(x=>x&&String(x.code)===String(a.sourceCode));
    const custAccId=custRow?String(custRow.id||""):"";
    /* glAccId = حساب الـGL المربوط بالعهدة؛ نفضّل قراءته من custodyCache (الأحدث) ثم من state.custodyCodes ثم من بيانات السلفة نفسها */
    let glAccId=String((custRow&&(custRow.gl_account_id||custRow.gl_account_code))||"");
    if(!glAccId) glAccId=hrAdvCustodyAccountId(a);
    if(!custAccId){ toast("السلفة اتحفظت على الجهاز وهتترفع للسيرفر تلقائيًا — بس مفيش حساب عهدة مطابق لكود "+String(a.sourceCode||"")+". تأكد من كود العهدة من «تكويد العهد»",true); try{ go("hrAdvances"); }catch(_){ } return false; }
    /* ملاحظة: مش هنحتاج glAccId لإدخال الحركة في custody_entries — بس للقيد (CGL.postOpen) لو المستخدم طلب ترحيل القيد كمان */
    /* حساب السلفة (المصروف): ناخده من السلفة لو مربوط، لو لأ نرجع لنوع السلفة live من الكتالوج (للسجلات القديمة اللي اتعملت قبل الفيكس) */
    let advAccId=String(a.accountId||""), advAccCode=String(a.accountCode||""), advAccName=String(a.accountName||"");
    if(!advAccId){ const _tLive=(state.hrAdvTypes||[]).find(x=>String(x.id)===String(a.advTypeId)); if(_tLive&&_tLive.accountId){ advAccId=String(_tLive.accountId); advAccCode=String(_tLive.accountCode||""); advAccName=String(_tLive.accountName||""); /* نحدّث السلفة عشان الدفعات الجاية */ a.accountId=advAccId; a.accountCode=advAccCode; a.accountName=advAccName; } }
    if(!advAccId){ toast("نوع السلفة ("+String(hrAdvTypeName(a)||a.advTypeNo||"—")+") مش مربوط بحساب — اربطه من «أرقام السلف» الأول علشان القيد يتكوّن بحساب المصروف صح",true); try{ go("hrAdvances"); }catch(_){ } return false; }
    try{
      const desc="سلفة بعهدة — "+((hrAdvNo(a)?hrAdvNo(a)+" ":"")+(hrAdvTypeName(a)||""))+" — "+hrEmpName(a.empId)+(a.note?" — "+a.note:"");
      const q=await sb.from("custody_entries").insert({account_id:custAccId,entry_type:"out",entry_date:a.date||today(),amount:amt,description:desc,project:"",
        gl_account_id:advAccId,gl_account_code:advAccCode,gl_account_name:advAccName,
        created_by:(typeof custodyUserName==="function"?custodyUserName():((curU()||{}).name||""))}).select().single();
      if(q.error) throw q.error;
      const ent=q.data||{};
      try{ if(window.custodyCache&&Array.isArray(custodyCache.entries)) custodyCache.entries.push(ent); }catch(_){ }
      a.disbursedTotal=Math.round(((+a.disbursedTotal||0)+amt)*100)/100; a.autoDisbursed=true; a.disbursePath="custody";
      if(a.disbursedTotal>=((+a.amount||0)-0.005)){ a.status="disbursed"; a.disbursedAt=new Date().toISOString(); }
      if(ent&&ent.id){ a.custodyEntryId=ent.id; a.custodyEntryIds=(a.custodyEntryIds||[]).concat([ent.id]); }
      saveState(); try{ igSyncPushBg("hrAdvances",a); }catch(_){ }
      try{ if(typeof custodyLoad==="function") custodyLoad(); }catch(_){ }
      try{ hrAudit("adv_auto_custody","صرف أوتوماتيك لسلفة "+hrAdvNo(a)+" من العهدة "+String(a.sourceName||"")+" بمبلغ "+fmt(amt)); }catch(_){ }
      if(o.post&&ent&&ent.id){
        if(!glAccId){ toast("✓ اتسحبت السلفة من العهدة ("+String(a.sourceName||"")+") — لكن القيد مش هيترحّل: العهدة مش مربوطة بحساب GL. اربطها من «تكويد العهد» وبعدين ارحّل القيد من شاشة العهد",true); }
        else { try{ if(typeof CGL!=="undefined"&&CGL.postOpen) await CGL.postOpen(ent.id); }catch(_){ } }
      }
      toast("✓ اتسحبت السلفة من العهدة ("+String(a.sourceName||"")+")"+(o.post&&glAccId?"":" — القيد من شاشة العهد"));
      if(o.stay){ try{ go(currentPage); }catch(_){ } } else { try{ go("hrAdvances"); }catch(_){ } }
      try{ if(currentPage==="hrAdvances") go("hrAdvances"); }catch(_){ }
      return true;
    }catch(e){
      toast("اتحفظت السلفة بس ما اتصرفتش من العهدة: "+String((e&&e.message)||e),true); try{ go("hrAdvances"); }catch(_){ }
      return false;
    }
  }
  /* خزنة / بنك: نفس دالة السيرفر الذرية اللي زر الصرف القديم بيستخدمها (قيد + سجل صرف في معاملة واحدة) */
  try{
    let _pe=null;
    if(!a.serverId){ try{ const sid=await igSyncPush("hrAdvances",a); if(sid) a.serverId=sid; }catch(e){ _pe=e; } }
    if(!a.serverId) throw new Error("السلفة محتاجة مزامنة مع السيرفر الأول"+(_pe?": "+String((_pe&&_pe.message)||_pe):""));
    const srcAcc=String(a.sourceAccountId||"");
    if(!srcAcc) throw new Error("المصدر مش مربوط بحساب");
    if(!a.accountId) throw new Error("نوع السلفة مش مربوط بحساب");
    const jr=await sb.from("gl_journals").select("*");
    const j=(jr.data||[]).filter(x=>x.is_active!==false)[0];
    if(!j) throw new Error("مفيش يوميات متاحة للصرف");
    const rr=await sb.rpc("ig_hr_disburse_advance",{p_advance_id:a.serverId,p_amount:amt,p_journal_id:j.id,p_advance_account:a.accountId,p_source_account:srcAcc,p_op_key:"adv-"+a.id+"-"+amt,p_date:a.date||today()});
    if(rr.error) throw rr.error;
    const r=rr.data||{}; if(!r.entry_id) throw new Error("لم يرجع السيرفر رقم قيد");
    a.disbursedTotal=Math.round(((+a.disbursedTotal||0)+amt)*100)/100; a.autoDisbursed=true; a.disbursePath=(a.source==="bank"?"bank":"cash");
    a.postedEntryId=r.entry_id; a.postedEntryNo=String(r.entry_no||"");
    if(r.fully_disbursed||a.disbursedTotal>=((+a.amount||0)-0.005)){ a.status="disbursed"; a.disbursedAt=new Date().toISOString(); }
    saveState(); try{ igSyncPushBg("hrAdvances",a); }catch(_){ }
    try{ hrAudit("adv_auto_cash","صرف أوتوماتيك لسلفة "+hrAdvNo(a)+" من "+String(a.sourceName||"")+" بمبلغ "+fmt(amt)+" — قيد "+String(r.entry_no||"")); }catch(_){ }
    toast("✓ اتحفظت واتصرفت من "+String(a.sourceName||"")+" — قيد رقم "+String(r.entry_no||""));
    try{ go("hrAdvances"); }catch(_){ }
    return true;
  }catch(e){
    const m=String((e&&e.message)||e);
    toast("اتحفظت السلفة بس ما اتصرفتش: "+m,true); try{ go("hrAdvances"); }catch(_){ }
    return false;
  }
}
/* ===== gz31: رقم السلفة من منظومة «أرقام السلف» (hrAdvTypes) — بيُقرأ لايف من الكتالوج ===== */
function hrAdvTypeOf(a){ return (state.hrAdvTypes||[]).find(t=>String(t.id)===String(a&&a.advTypeId))||null; }
function hrAdvNo(a){ const t=hrAdvTypeOf(a); return String((t&&t.no)||(a&&a.advTypeNo)||"").trim(); }
function hrAdvTypeName(a){ const t=hrAdvTypeOf(a); return String((t&&t.name)||(a&&a.advTypeName)||"").trim(); }
function hrAdvTypeText(a){ return hrAdvTypeName(a)||""; }
/* ===== gz31: صرف السلفة من العهدة — حركة واحدة في custody_entries، والترحيل من شاشة العهد ===== */
function hrAdvCustodyEntryId(a){ return (a&&(a.custodyEntryId||(((a.custodyEntryIds||[]).slice(-1))[0])))||""; }
function hrAdvCustodyAccountId(a){
  const ca=(state.custodyCodes||[]).find(x=>String(x.code)===String(a&&a.sourceCode))||null;
  return String((a&&a.sourceAccountId)||(ca&&ca.accountId)||"");
}

let hrAdvCustBusy=false;

/* ===== gz30: تقرير «بيان السلف» + تسميات مشتركة ===== */
function hrAdvStatusLabel(a){
  if(!a) return "—";
  if(a.status==="requested") return "بانتظار الاعتماد";
  if(a.status==="rejected") return "مرفوضة";
  if(a.status==="disbursed") return "مصروفة";
  if(a.status==="approved") return (+a.disbursedTotal>0?"مصروفة جزئيًا":"معتمدة، بانتظار الصرف");
  return a.postedEntryNo?("مرحّلة — قيد "+a.postedEntryNo):"غير مُرحّل";
}
function hrAdvStatusShort(a){
  if(!a) return "—";
  if(a.status==="requested") return "بانتظار الاعتماد";
  if(a.status==="rejected") return "مرفوضة";
  if(a.status==="disbursed") return "مصروفة";
  if(a.status==="approved") return (+a.disbursedTotal>0?"مصروفة جزئيًا":"معتمدة");
  return a.postedEntryNo?("مرحّلة "+a.postedEntryNo):"غير مُرحّل";
}
function hrAdvSourceLabel(a){
  if(!a) return "—";
  const k=a.source==="bank"?"بنك":a.source==="custody"?"عهدة":"خزنة";
  return k+(a.sourceName?": "+a.sourceName:"");
}
const hrAdvReportFilters={no:"",emp:"",from:"",to:""};
function hrAdvReportClear(){ hrAdvReportFilters.no=""; hrAdvReportFilters.emp=""; hrAdvReportFilters.from=""; hrAdvReportFilters.to=""; go("hrAdvReport"); }
function hrAdvReportRows(){
  const f=hrAdvReportFilters, no=String(f.no||"").trim().toLowerCase();
  return (state.hrAdvances||[]).filter(a=>{
    if(!a) return false;
    if(f.emp && String(a.empId)!==String(f.emp)) return false;
    if(f.from && String(a.date||"")<f.from) return false;
    if(f.to && String(a.date||"")>f.to) return false;
    if(no){
      const hay=[hrAdvNoFull(a),hrAdvNo(a),a.advTypeNo,a.advTypeName,a.postedEntryNo,String(a.id||"").slice(0,8),hrEmpName(a.empId)].join(" ").toLowerCase();
      if(hay.indexOf(no)<0) return false;
    }
    return true;
  }).sort((x,y)=>String(y.date||"").localeCompare(String(x.date||"")));
}
function viewHrAdvReport(){
  const canP=can("hrAdvances","print");
  const f=hrAdvReportFilters, emps=(state.hrEmployees||[]), rows=hrAdvReportRows();
  const tot=rows.reduce((n,a)=>n+(+a.amount||0),0);
  const paid=rows.reduce((n,a)=>n+(+a.disbursedTotal||0),0);
  const body=rows.map(a=>`<tr>
      <td class="c-order">${escapeHtml(hrAdvNo(a)||"—")}${hrAdvTypeText(a)?`<div style="font-size:9.5px;color:#6b7280;font-weight:700">${escapeHtml(hrAdvTypeText(a))}</div>`:``}</td>
      <td class="c-party">${escapeHtml(hrEmpName(a.empId))}</td>
      <td>${escapeHtml(a.date||"—")}</td>
      <td class="n">${fmt(a.amount)}</td>
      <td class="n">${fmt(+a.disbursedTotal||0)}</td>
      <td class="n c-bal">${fmt(hrAdvRemaining(a))}</td>
      <td>${escapeHtml(hrAdvEndDate(a)||"—")}</td>
      <td>${escapeHtml(hrAdvSourceLabel(a))}</td>
      <td>${escapeHtml(hrAdvStatusLabel(a))}</td>
    </tr>`).join("")||`<tr><td colspan="9" style="text-align:center;color:#6b7280">لا توجد سلف مطابقة للفلاتر</td></tr>`;
  return `<div class="tx-page hr-adv-report">
    <div class="page-head"><h2>📋 بيان السلف</h2><span class="chip gold">${rows.length} سلفة</span><div class="spacer"></div></div>
    ${hrAdvDueWarnHtml()}
    <div class="adv-acts">
      <button class="btn ghost sm" onclick="hrAdvReportClear()">مسح الفلاتر</button>
      ${canP?`<button class="btn ghost sm" onclick="hrAdvReportPrint()">🖨 طباعة / PDF</button>
      <button class="btn sm" onclick="hrAdvReportShare()">↗ مشاركة</button>`:``}
    </div>
    <div class="cr-filterbar open" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <div class="fld"><label>رقم السلفة</label><input class="inp" value="${escapeAttr(f.no)}" placeholder="رقم السلفة / نوع السلفة / رقم القيد" oninput="hrAdvReportFilters.no=this.value" onchange="go('hrAdvReport')"></div>
      <div class="fld"><label>الموظف</label><select class="inp" onchange="hrAdvReportFilters.emp=this.value;go('hrAdvReport')"><option value="">كل الموظفين</option>${emps.map(e=>`<option value="${escapeAttr(e.id)}" ${String(f.emp)===String(e.id)?"selected":""}>${escapeHtml(e.name)}</option>`).join("")}</select></div>
      <div class="fld"><label>من تاريخ</label><input class="inp" type="date" value="${escapeAttr(f.from)}" onchange="hrAdvReportFilters.from=this.value;go('hrAdvReport')"></div>
      <div class="fld"><label>إلى تاريخ</label><input class="inp" type="date" value="${escapeAttr(f.to)}" onchange="hrAdvReportFilters.to=this.value;go('hrAdvReport')"></div>
    </div>
    <div class="card" style="overflow:auto"><table class="rprt-tbl">
      <thead><tr><th>رقم السلفة</th><th>الموظف</th><th>التاريخ</th><th>المبلغ</th><th>المصروف</th><th>المتبقي</th><th>ينتهي</th><th>المصدر / العهدة</th><th>الحالة</th></tr></thead>
      <tbody>${body}</tbody>
      <tfoot><tr><td colspan="3">الإجمالي (${rows.length})</td><td class="n">${fmt(tot)}</td><td class="n">${fmt(paid)}</td><td class="n">${fmt(tot-paid)}</td><td colspan="3"></td></tr></tfoot>
    </table></div>
  </div>`;
}
/* ===== gz34: كشف حساب السلفة ===== */
const hrAdvStmtF={emp:"",adv:"",from:"",to:""};
function hrAdvStmtClear(){ hrAdvStmtF.emp=""; hrAdvStmtF.adv=""; hrAdvStmtF.from=""; hrAdvStmtF.to=""; go("hrAdvStatement"); }
function hrAdvStmtRows(){
  const f=hrAdvStmtF, out=[];
  (state.hrAdvances||[]).forEach(a=>{
    if(!a) return;
    if(f.emp&&String(a.empId)!==String(f.emp)) return;
    if(f.adv&&String(a.id)!==String(f.adv)) return;
    const ref=hrAdvNoFull(a)||"—", emp=hrEmpName(a.empId);
    if(a.date) out.push({d:hrAdvD10(a.date),ref,emp,desc:"صرف سلفة",dr:Math.round((+a.amount||0)*100)/100,cr:0});
    (a.installments||[]).forEach(i=>{
      const dd=hrAdvD10(i.deductedAt)||(String(i.month||"")?String(i.month)+"-01":"");
      if(!(i.deductedRun||i.deductedAt)) return;
      out.push({d:dd,ref,emp,desc:"خصم قسط "+i.no+(i.month?" ("+i.month+")":""),dr:0,cr:Math.round((+i.amount||0)*100)/100});
    });
  });
  const rows=out.filter(r=>(!f.from||r.d>=f.from)&&(!f.to||r.d<=f.to))
    .sort((x,y)=>String(x.d).localeCompare(String(y.d))||String(x.ref).localeCompare(String(y.ref)));
  const balBy={};
  rows.forEach(r=>{ const k=String(r.ref||""); balBy[k]=Math.round(((balBy[k]||0)+r.dr-r.cr)*100)/100; r.bal=balBy[k]; });
  return rows;
}
function hrAdvStmtTableHtml(rows){
  const body=rows.map(r=>`<tr>
      <td>${escapeHtml(r.d||"—")}</td>
      <td class="c-order">${escapeHtml(r.ref)}</td>
      <td class="c-party">${escapeHtml(r.emp)}</td>
      <td style="text-align:right">${escapeHtml(r.desc)}</td>
      <td class="n">${r.dr?fmt(r.dr):""}</td>
      <td class="n">${r.cr?fmt(r.cr):""}</td>
      <td class="n c-bal">${fmt(r.bal)}</td>
    </tr>`).join("")||`<tr><td colspan="7" style="text-align:center;color:#6b7280">لا توجد حركة في الفترة المحددة</td></tr>`;
  const td=rows.reduce((n,r)=>n+r.dr,0), tc=rows.reduce((n,r)=>n+r.cr,0);
  return `<table class="rprt-tbl">
      <thead><tr><th>التاريخ</th><th>رقم السلفة</th><th>الموظف</th><th>البيان</th><th>مدين (صرف)</th><th>دائن (خصم/سداد)</th><th>الرصيد الجاري</th></tr></thead>
      <tbody>${body}</tbody>
      <tfoot><tr><td colspan="4">الإجمالي (${hrAdvStmtCount(rows.length)})</td><td class="n">${fmt(td)}</td><td class="n">${fmt(tc)}</td><td class="n">${fmt(td-tc)}</td></tr></tfoot>
    </table>`;
}
function hrAdvStmtCount(n){ n=Math.abs(Math.round(+n||0)); return n===0?"0 حركة":(n===1?"حركة واحدة":(n===2?"حركتان":(n>=3&&n<=10?n+" حركات":n+" حركة"))); }
function hrAdvStmtQuickRange(k){
  const iso=d=>{ const x=new Date(d.getTime()-d.getTimezoneOffset()*60000); return x.toISOString().slice(0,10); };
  const t=new Date(), t0=new Date(t.getFullYear(),t.getMonth(),t.getDate());
  if(k==="today") return [iso(t0),iso(t0)];
  if(k==="yday"){ const y=new Date(t0); y.setDate(y.getDate()-1); return [iso(y),iso(y)]; }
  if(k==="week"){ const st=new Date(t0); st.setDate(st.getDate()-((t0.getDay()+1)%7)); const en=new Date(st); en.setDate(en.getDate()+6); return [iso(st),iso(en)]; }
  if(k==="month") return [iso(new Date(t0.getFullYear(),t0.getMonth(),1)),iso(new Date(t0.getFullYear(),t0.getMonth()+1,0))];
  return [(typeof igYearStart==="function"?igYearStart():t0.getFullYear()+"-01-01"),(typeof igYearEnd==="function"?igYearEnd():t0.getFullYear()+"-12-31")];
}
function hrAdvStmtQuickBar(){
  const PRE=[["today","اليوم"],["yday","أمس"],["week","الأسبوع ده"],["month","الشهر ده"],["year","السنة"]], f=hrAdvStmtF;
  let hit=""; PRE.forEach(p=>{ const r=hrAdvStmtQuickRange(p[0]); if(f.from===r[0]&&f.to===r[1]) hit=p[0]; });
  return `<div class="ig-dp" role="group" aria-label="فترات سريعة"><label class="ig-dp-lbl">فترات سريعة</label><select class="ig-dp-sel${hit?" on":""}" aria-label="فترات سريعة" onchange="hrAdvStmtQuick(this.value)"><option value="">اختر فترة…</option>${PRE.map(p=>`<option value="${p[0]}" ${hit===p[0]?"selected":""}>${p[1]}</option>`).join("")}</select></div>`;
}
function hrAdvStmtQuick(k){ if(!k) return; const r=hrAdvStmtQuickRange(k); hrAdvStmtF.from=r[0]; hrAdvStmtF.to=r[1]; go("hrAdvStatement"); }
function hrAdvStmtDate(k,el){
  const v=String((el&&el.value)||"").trim();
  if(v&&!/^\d{4}-\d{2}-\d{2}$/.test(v)){ toast("التاريخ بصيغة YYYY-MM-DD",true); if(el) el.value=hrAdvStmtF[k]||""; return; }
  hrAdvStmtF[k]=v; go("hrAdvStatement");
}
function viewHrAdvStatement(){
  const canP=can("hrAdvances","print"), f=hrAdvStmtF, rows=hrAdvStmtRows();
  const emps=(state.hrEmployees||[]), advs=(state.hrAdvances||[]).filter(a=>!f.emp||String(a.empId)===String(f.emp));
  return `<div class="tx-page hr-adv-stmt">
    <div class="page-head"><h2>📄 كشف حساب السلفة</h2><span class="chip gold">${hrAdvStmtCount(rows.length)}</span><div class="spacer"></div></div>
    <div class="adv-acts">
      <button class="btn ghost sm" onclick="hrAdvStmtClear()">مسح الفلاتر</button>
      ${canP?`<button class="btn ghost sm" onclick="hrAdvStmtPrint()">🖨 طباعة / PDF</button>
      <button class="btn sm" onclick="hrAdvStmtShare()">↗ مشاركة</button>`:``}
    </div>
    <div class="cr-filterbar open" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <div class="fld"><label>الموظف</label><select class="inp" onchange="hrAdvStmtF.emp=this.value;hrAdvStmtF.adv='';go('hrAdvStatement')"><option value="">كل الموظفين</option>${emps.map(e=>`<option value="${escapeAttr(e.id)}" ${String(f.emp)===String(e.id)?"selected":""}>${escapeHtml(e.name)}</option>`).join("")}</select></div>
      <div class="fld"><label>السلفة</label><select class="inp" onchange="hrAdvStmtF.adv=this.value;go('hrAdvStatement')"><option value="">كل السلف</option>${advs.map(a=>`<option value="${escapeAttr(a.id)}" ${String(f.adv)===String(a.id)?"selected":""}>${escapeHtml((hrAdvNoFull(a)||"—")+" — "+hrEmpName(a.empId))}</option>`).join("")}</select></div>
      <div class="fld"><label>من تاريخ</label><input class="inp" type="text" inputmode="numeric" dir="ltr" placeholder="YYYY-MM-DD" maxlength="10" value="${escapeAttr(f.from)}" onchange="hrAdvStmtDate('from',this)"></div>
      <div class="fld"><label>إلى تاريخ</label><input class="inp" type="text" inputmode="numeric" dir="ltr" placeholder="YYYY-MM-DD" maxlength="10" value="${escapeAttr(f.to)}" onchange="hrAdvStmtDate('to',this)"></div>
      ${hrAdvStmtQuickBar()}
    </div>
    <div class="card" style="overflow:auto">${hrAdvStmtTableHtml(rows)}</div>
  </div>`;
}
function hrAdvStatementHTML(){
  const f=hrAdvStmtF, rows=hrAdvStmtRows(), cur=(state.settings.currency||"ج.م");
  const td=rows.reduce((n,r)=>n+r.dr,0), tc=rows.reduce((n,r)=>n+r.cr,0);
  const filt=[];
  if(f.emp) filt.push("الموظف: "+hrEmpName(f.emp));
  if(f.adv){ const a=(state.hrAdvances||[]).find(x=>x.id===f.adv); filt.push("السلفة: "+(hrAdvNoFull(a)||"")); }
  if(f.from) filt.push("من: "+f.from);
  if(f.to) filt.push("إلى: "+f.to);
  return igProReportHtml({emoji:"📄",title:"كشف حساب السلفة",titleEn:"ADVANCE STATEMENT",
    sub:"حركة السلفة: صرف / خصم أقساط / سداد — برصيد جاري",
    filters:filt,
    kpis:[{lbl:"عدد الحركات",val:rows.length,color:"#64748b"},
          {lbl:"إجمالي الصرف",val:fmt(td)+" "+cur,color:"#0f2a52"},
          {lbl:"إجمالي المخصوم",val:fmt(tc)+" "+cur,color:"#059669"},
          {lbl:"الرصيد",val:fmt(td-tc)+" "+cur,color:"#b45309"}],
    tableHtml:hrAdvStmtTableHtml(rows), note:"كشف حساب السلفة — "+new Date().toLocaleDateString("ar-EG-u-nu-latn")});
}
function hrAdvStmtPrint(){ try{ igPreviewPdf(hrAdvStatementHTML(),"hr-advance-statement","كشف حساب السلفة"); }catch(e){ toast("تعذر تجهيز الطباعة: "+((e&&e.message)||e),true); } }
async function hrAdvStmtShare(){
  const rows=hrAdvStmtRows(); if(!rows.length){ toast("مفيش حركة للمشاركة",true); return; }
  const html=hrAdvStatementHTML();
  const key=igShareKeyOf("advstmt",html);
  const build=async()=>{ const pdf=await igHtmlStringToVectorPdf(html); return new File([pdf.output("blob")],"كشف-حساب-السلفة.pdf",{type:"application/pdf"}); };
  await igShareAfterBuild(key,build,{title:"كشف حساب السلفة", fileName:"كشف-حساب-السلفة.pdf", okMsg:false,
    onError:(e)=>toast("تعذر تجهيز المشاركة: "+((e&&e.message)||e),true)});
}
function hrAdvReportHTML(){
  const f=hrAdvReportFilters, rows=hrAdvReportRows(), cur=(state.settings.currency||"ج.م");
  const tot=rows.reduce((n,a)=>n+(+a.amount||0),0), paid=rows.reduce((n,a)=>n+(+a.disbursedTotal||0),0);
  const filt=[];
  if(f.no) filt.push("رقم السلفة: "+f.no);
  if(f.emp) filt.push("الموظف: "+hrEmpName(f.emp));
  if(f.from) filt.push("من: "+f.from);
  if(f.to) filt.push("إلى: "+f.to);
  const body=rows.map(a=>`<tr>
      <td class="c-order">${escapeHtml(hrAdvNo(a)||"—")}${hrAdvTypeText(a)?`<div style="font-size:9.5px;color:#6b7280;font-weight:700">${escapeHtml(hrAdvTypeText(a))}</div>`:``}</td>
      <td class="c-party">${escapeHtml(hrEmpName(a.empId))}</td>
      <td>${escapeHtml(a.date||"—")}</td>
      <td class="n">${fmt(a.amount)}</td>
      <td class="n">${fmt(+a.disbursedTotal||0)}</td>
      <td class="n c-bal">${fmt(hrAdvRemaining(a))}</td>
      <td>${escapeHtml(hrAdvEndDate(a)||"—")}</td>
      <td>${escapeHtml(hrAdvSourceLabel(a))}</td>
      <td>${escapeHtml(hrAdvStatusLabel(a))}</td>
    </tr>`).join("");
  const tableHtml=`<table class="rprt-tbl">
      <thead><tr><th>رقم السلفة</th><th>الموظف</th><th>التاريخ</th><th>المبلغ</th><th>المصروف</th><th>المتبقي</th><th>ينتهي</th><th>المصدر / العهدة</th><th>الحالة</th></tr></thead>
      <tbody>${body||`<tr><td colspan="8">لا توجد سلف مطابقة للفلاتر</td></tr>`}</tbody>
      <tfoot><tr><td colspan="3">الإجمالي (${rows.length})</td><td class="n">${fmt(tot)}</td><td class="n">${fmt(paid)}</td><td class="n">${fmt(tot-paid)}</td><td colspan="3"></td></tr></tfoot>
    </table>`;
  return igProReportHtml({emoji:"📋",title:"بيان السلف",titleEn:"ADVANCES STATEMENT",
    sub:"سلف الموظفين — المبالغ والمصدر وحالة الصرف",
    filters:filt,
    kpis:[{lbl:"عدد السلف",val:rows.length+" سلفة",color:"#64748b"},
          {lbl:"الإجمالي",val:fmt(tot)+" "+cur,color:"#0f2a52"},
          {lbl:"المصروف",val:fmt(paid)+" "+cur,color:"#059669"},
          {lbl:"المتبقي",val:fmt(tot-paid)+" "+cur,color:"#b45309"}],
    tableHtml, note:"بيان السلف — "+new Date().toLocaleDateString("ar-EG-u-nu-latn")});
}
function hrAdvReportPrint(){ try{ igPreviewPdf(hrAdvReportHTML(),"hr-advances-statement","بيان السلف"); }catch(e){ toast("تعذر تجهيز الطباعة: "+((e&&e.message)||e),true); } }
async function hrAdvReportShare(){
  const rows=hrAdvReportRows();
  if(!rows.length){ toast("لا توجد سلف للمشاركة",true); return; }
  const html=hrAdvReportHTML();
  const key=igShareKeyOf("advrep",html);
  const build=async()=>{ const pdf=await igHtmlStringToVectorPdf(html); return new File([pdf.output("blob")],"بيان-السلف.pdf",{type:"application/pdf"}); };
  await igShareAfterBuild(key,build,{title:"بيان السلف", fileName:"بيان-السلف.pdf", okMsg:false,
    onError:(e)=>toast("تعذر تجهيز المشاركة: "+((e&&e.message)||e),true)});
}
function saAdvItems(){
  const u=curU(); if(!u) return [];
  const canPay=isAdmin()||can("payments","add"); if(!canPay) return [];
  return (state.hrAdvances||[]).filter(a=>a&&a.status==="approved"&&!a.postedEntryNo&&!a.disbursedAt&&hrAdvRemaining(a)>0&&a.source!=="custody"&&hrAdvSourceChoices("cash").some(x=>x.code===String(a.sourceCode)));
}
/* شاشة صرف سلفة (مُجهّزة ببيانات السلفة المعتمدة). التأكيد مقفول لحد تركيب دالة السيرفر الذرية: لا قيد ولا صرف من هنا. */
const HR_ADV_DISBURSE_RPC=true;   // دالة السيرفر ig_hr_disburse_advance موجودة ومراجَعة؛ الاستدعاء ذري على السيرفر
let hrAdvDisbBusy=false;
/* تابة «سلف» داخل شاشة الصرف النقدي (جنب سداد مورد/تسويات): الموظف بدل المورد، والمستخدم بيدخل المبلغ. */
function hrAdvRemaining(a){ return Math.max(0,Math.round(((+a.amount||0)-(+a.disbursedTotal||0))*100)/100); }
async function txAdvTabShow(preset){
  const mb=document.querySelector("#modalBackdrop .mbody"); if(!mb||window.__txAdvOn&&document.getElementById("txAdvPanel")) return;
  if(!(isAdmin()||can("payments","add"))){ toast("لا تملك صلاحية الصرف",true); return; }
  if(window.__txKind==="gl"&&typeof txGlSync==="function") txGlSync();
  window.__txAdvOn=true;
  ["txSaveNewBtn","txSavePostBtn"].forEach(i=>{ const e=document.getElementById(i); if(e){ e.dataset.advHide=e.style.display||"-"; e.style.display="none"; } });
  try{ const m=document.getElementById("saMini"); if(m) m.remove(); saMiniOpen=false; }catch(_){ }
  [...mb.children].forEach(c=>{ if(c.classList.contains("tx-kind")) return; c.dataset.advHide=c.style.display||"-"; c.style.display="none"; });
  document.querySelectorAll(".tx-kind-btn").forEach(b=>b.classList.toggle("on",b.dataset.kind==="adv"));
  const list=saAdvItems(); window._txAdvList=list;
  try{ if(typeof mdAccEnsure==="function") await mdAccEnsure(); }catch(_){ }
  const accs=(typeof glState!=="undefined"?(glState.accounts||[]):[]).filter(x=>x&&(x.account_code||x.code)&&x.is_group!==true&&x.allow_posting!==false&&x.is_active!==false);
  let journals=[]; try{ const jr=await sb.from("gl_journals").select("*"); journals=(jr.data||[]).filter(j=>j.is_active!==false); }catch(_){ }
  window._txAdvJ=journals;
  const pid=preset||window.__txAdvPreset||""; window.__txAdvPreset="";
  const d=document.createElement("div"); d.id="txAdvPanel"; d.style.paddingBottom="64px";
  /* gz30: بيان السلف الجاهزة للصرف — السلفة ومصدرها، والضغط على الصف يفتحها (نفس نمط بيان الشيكات) */
  const _advSum = list.length
    ? `<div class="card" style="margin:8px 0 2px;padding:0;overflow:auto;border:1px solid #e6d5a8">
        <div style="padding:7px 12px;background:linear-gradient(90deg,#fffaf0,#f8efd8);border-bottom:1px solid #e6d5a8;font-weight:800;color:#78540a;font-size:12.5px">📋 بيان السلف الجاهزة للصرف — ${list.length} سلفة</div>
        <table style="width:100%;font-size:12px;border-collapse:collapse"><thead><tr style="background:#0f2a52;color:#fff">
          <th style="padding:6px 8px;text-align:right">رقم السلفة</th><th style="padding:6px 8px;text-align:right">الموظف</th><th style="padding:6px 8px;text-align:left">المبلغ</th><th style="padding:6px 8px;text-align:right">المصدر / العهدة</th><th style="padding:6px 8px;text-align:right">الحالة</th></tr></thead><tbody>
        ${list.map(a=>`<tr data-adv="${escapeAttr(a.id)}" style="cursor:pointer;border-bottom:1px solid #eef2f8" onclick="txAdvPickRow('${escapeAttr(a.id)}')">
          <td style="padding:6px 8px;font-weight:800;color:#92400e">${escapeHtml(hrAdvNoFull(a)||"—")}${hrAdvTypeText(a)?`<div style="font-size:10px;color:#6b7280;font-weight:700">${escapeHtml(hrAdvTypeText(a))}</div>`:``}</td>
          <td style="padding:6px 8px"><b>${escapeHtml(hrEmpName(a.empId))}</b></td>
          <td style="padding:6px 8px;text-align:left;font-weight:700;white-space:nowrap;min-width:78px">${fmt(a.amount)}</td>
          <td style="padding:6px 8px">${escapeHtml(hrAdvSourceLabel(a))}</td>
          <td style="padding:6px 8px"><span class="chip warn" style="white-space:nowrap">${escapeHtml(hrAdvStatusShort(a))}</span></td>
        </tr>`).join("")}
        </tbody></table></div>`
    : `<div class="chip warn" style="display:block;margin:8px 0">لا توجد سلف معتمدة جاهزة للصرف</div>`;
  d.innerHTML=_advSum+`<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-top:10px">
    <label class="fld"><span>الموظف / طلب السلفة *</span><select class="inp" id="txAdvReq" onchange="txAdvTabPick()"><option value="">— اختر —</option>${list.map(a=>`<option value="${escapeAttr(a.id)}" ${a.id===pid?"selected":""}>${escapeHtml(hrEmpName(a.empId)+" — معتمد "+fmt(a.amount)+(a.disbursedTotal?" (متبقي "+fmt(hrAdvRemaining(a))+")":""))}</option>`).join("")}</select></label>
    <label class="fld"><span>الخزنة (من الطلب)</span><input class="inp" id="txAdvSafe" disabled></label>
    <label class="fld"><span>المبلغ المصروف *</span><input class="inp num" type="number" min="0" step="0.01" id="txAdvAmt" placeholder="0.00"></label>
    <label class="fld"><span>اليومية *</span><select class="inp" id="txAdvJr">${journals.map(j=>`<option value="${escapeAttr(String(j.id))}">${escapeHtml(String(j.journal_code)+" — "+(j.journal_name||""))}</option>`).join("")}</select></label>
  </div>
  <div class="chip warn" style="display:block;margin-top:8px">القيد: مدين حساب السلفة / دائن حساب الخزنة. ${HR_ADV_DISBURSE_RPC?"":"التأكيد مقفول حاليًا: دالة السيرفر الذرية غير مركّبة، ولن يتم أي قيد أو صرف من هنا."} الصرف الجزئي لا يعتبر الطلب مدفوعًا بالكامل.</div>`;
  if(!window.__txAdvOn||!mb.isConnected)return; mb.appendChild(d); txAdvTabPick();
}
function txAdvTabHide(){
  window.__txAdvOn=false; const p=document.getElementById("txAdvPanel"); if(p) p.remove();
  document.querySelectorAll("#modalBackdrop .mbody > *, #txSaveNewBtn, #txSavePostBtn").forEach(c=>{ if(c.dataset.advHide!==undefined){ c.style.display=c.dataset.advHide==="-"?"":c.dataset.advHide; delete c.dataset.advHide; } });
}
/* gz30: الضغط على صف في بيان السلف يفتح السلفة في النموذج */
function txAdvPickRow(id){
  try{
    const s=document.getElementById("txAdvReq"); if(!s) return;
    s.value=String(id);
    document.querySelectorAll('#txAdvPanel tr[data-adv]').forEach(tr=>{ tr.style.background = (tr.getAttribute("data-adv")===String(id))?"#fff7df":""; });
    txAdvTabPick();
  }catch(e){}
}
function txAdvTabPick(){
  const id=(document.getElementById("txAdvReq")||{}).value; const a=(state.hrAdvances||[]).find(x=>x.id===id);
  const sf=document.getElementById("txAdvSafe"), am=document.getElementById("txAdvAmt"); if(!sf||!am) return;
  sf.value=a?(a.sourceName||""):""; am.value=a?hrAdvRemaining(a):""; if(a) am.max=hrAdvRemaining(a);
}
async function txAdvTabSave(){
  const g=i=>(document.getElementById(i)||{}).value||"";
  const id=g("txAdvReq"), a=(state.hrAdvances||[]).find(x=>x.id===id);
  if(!a){ toast("اختر الموظف / طلب السلفة",true); return; }
  if(a.status!=="approved"||a.source==="custody"){ toast("السلفة دي مش بانتظار الصرف من الخزنة",true); return; }
  const amt=Math.round((+g("txAdvAmt"))*100)/100;
  if(!(amt>0)){ toast("أدخل مبلغ الصرف",true); return; }
  if(amt>hrAdvRemaining(a)){ toast("المبلغ أكبر من المتبقي من المبلغ المعتمد ("+fmt(hrAdvRemaining(a))+")",true); return; }
  const _tA=a.advTypeId?(state.hrAdvTypes||[]).find(x=>String(x.id)===String(a.advTypeId)):null;
  const acc=String((_tA&&_tA.accountId)||a.accountId||""), jr=g("txAdvJr");
  if(!acc){ toast("نوع السلفة مش مربوط بحساب — اربطه من شاشة «أرقام السلف» الأول",true); return; }
  if(!jr){ toast("اختر اليومية",true); return; }
  if(a.advTypeId){ const t=(state.hrAdvTypes||[]).find(x=>x.id===a.advTypeId);
    if(!t||!t.accountId){ toast("رقم السلفة غير مربوط بحساب — اربطه من أرقام السلف",true); return; }
    if(!t.serverId){ toast("زامن أرقام السلف مع السيرفر أولًا (شغّل ملف SQL)",true); return; }
  }
  if(!HR_ADV_DISBURSE_RPC){ toast("الصرف غير مفعّل: دالة السيرفر الذرية غير مركّبة. ما اتعملش أي صرف أو قيد",true); return; }
  if(!(isAdmin()||can("payments","add"))){ toast("لا تملك صلاحية الصرف",true); return; }
  if(!a.serverId){ toast("الصرف متاح بعد مزامنة السلفة مع السيرفر",true); return; }
  const safe=(state.safes||[]).find(x=>String(x.code)===String(a.sourceCode)); const srcAcc=safe&&safe.accountId?String(safe.accountId):"";
  if(!srcAcc){ toast("الخزنة غير مربوطة بحساب. اربطها من البيانات الأساسية أولًا",true); return; }
  if(hrAdvDisbBusy){ toast("جاري الصرف بالفعل",true); return; }
  /* مفتاح عملية ثابت لكل محاولة: لو الرد ضاع وتكررت المحاولة بنفس المبلغ والحسابات يرجع نفس القيد ولا يتكرر الصرف */
  { const sig=[id,amt,acc,jr,srcAcc,a.disbursedTotal||0].join('|'); if(!a._opKey||a._opSig!==sig){ a._opSig=sig; a._opKey='op-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10); } }
  hrAdvDisbBusy=true;
  try{
    const rr=await sb.rpc("ig_hr_disburse_advance",{p_advance_id:a.serverId,p_amount:amt,p_journal_id:jr,p_advance_account:acc,p_source_account:srcAcc,p_op_key:a._opKey,p_date:today()});
    if(rr.error) throw rr.error;
    const r=rr.data||{}; if(!r.entry_id) throw new Error("لم يرجع السيرفر رقم قيد");
    /* السيرفر هو اللي كتب disbursements/disbursedTotal/status/postedEntry*: نقرأ السجل منه ولا نكتب فوقه أبدًا */
    delete a._opKey; delete a._opSig;
    let _ref=false; try{ _ref=await igSyncRefresh("hrAdvances",a); }catch(_){ }
    if(!_ref){ a.disbursedTotal=r.disbursed_total; a.accountId=acc; a.sourceAccountId=srcAcc;
      if(r.fully_disbursed){ a.status="disbursed"; a.disbursedAt=new Date().toISOString(); a.postedEntryId=r.entry_id; a.postedEntryNo=String(r.entry_no||""); } }
    saveState();
    toast("✓ تم الصرف بقيد رقم "+r.entry_no+(r.fully_disbursed?"":" (جزئي، المتبقي "+fmt(r.remaining)+")")); closeModal(); go("hrAdvances");
  }catch(e){ toast("ما اتصرفتش: "+((e&&e.message)||e),true); }
  finally{ hrAdvDisbBusy=false; }
}
function hrAdvDisburseList(){ hrAdvDisburseOpen(""); }
/* الضغط على إشعار السلف: يفتح شاشة الصرف النقدي (دفعة) على تابة «سلف» والطلب مختار */
function hrAdvDisburseOpen(id){
  if(!(isAdmin()||can("payments","add"))){ toast("لا تملك صلاحية الصرف",true); return; }
  try{ closeModal(); }catch(_){ }
  window.__txAdvPreset=id||""; openTxForm("out");
  setTimeout(()=>txAdvTabShow(window.__txAdvPreset),50);
}
function hrAdvRequestForm(){
  if(!can("hrAdvances","add")){ toast("لا تملك صلاحية الإضافة",true); return; }
  window._hrReqSwap=()=>{ const sel=document.querySelector("#hrqSrc"), el=document.querySelector("#hrqSrcName"); if(!el) return; const k=sel?sel.value:"cash";
    if(k==="custody" && typeof custodyCache!=="undefined" && !custodyCache.loaded){ try{ custodyLoad().then(()=>{ try{ window._hrReqSwap(); }catch(_){ } }).catch(()=>{ }); }catch(_){ } }
    const l=hrAdvSourceChoices(k);
    el.innerHTML=l.map(x=>`<option value="${escapeHtml(x.code)}">${escapeHtml(x.code+" — "+x.name)}</option>`).join("")||'<option value="">— لا توجد جهات متاحة لك —</option>'; };
  openModal("طلب سلفة",`
  <div class="hrq-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px">
    <label class="fld"><span>الموظف</span><select class="inp" id="hrqEmp">${(state.hrEmployees||[]).map(e=>`<option value="${e.id}">${escapeHtml(e.name)}</option>`).join("")}</select></label>
    <label class="fld"><span>التاريخ</span><input class="inp" id="hrqDate" type="date" value="${today()}"></label>
    <label class="fld"><span>المبلغ المطلوب</span><input class="inp" id="hrqAmt" type="number" step="any" min="0" value="" oninput="try{hrqSyncInst()}catch(e){}"></label>
    <label class="fld"><span>الصرف من</span><select class="inp" id="hrqSrc" onchange="_hrReqSwap()"><option value="cash">خزنة</option><option value="custody">عهدة</option></select></label>
    <label class="fld"><span>الخزنة / العهدة</span><select class="inp" id="hrqSrcName"></select></label>
    <label class="fld"><span>رقم السلفة</span><select class="inp" id="hrqType"><option value="">— بدون —</option>${(state.hrAdvTypes||[]).map(t=>`<option value="${escapeAttr(t.id)}">${escapeHtml((t.no||"")+" — "+(t.name||""))}</option>`).join("")}</select></label>
    <label class="fld" style="grid-column:1/-1"><span>البيان / السبب</span><input class="inp" id="hrqNote"></label>
  </div>
  <div style="margin-top:14px;padding:12px;background:#fffbea;border:1.5px solid #e6c36b;border-radius:10px">
    <div style="font-weight:800;color:#78540a;margin-bottom:10px;font-size:13px">📅 جدولة الأقساط <span style="font-weight:600;font-size:11px;color:#a67c00">(إلزامي — القسط بيتخصم من الراتب الشهري)</span></div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px">
      <label class="fld"><span>عدد الأقساط *</span><input class="inp" id="hrqInstN" type="number" min="1" max="60" step="1" value="1" onchange="hrqSyncInst()"></label>
      <label class="fld"><span>قيمة القسط *</span><input class="inp" id="hrqInstAmt" type="number" min="0" step="0.01" oninput="hrqSyncInst(true)"></label>
      <label class="fld"><span>بداية الخصم *</span><input class="inp" id="hrqInstStart" type="date" value="${hrAdvMonthEnd?hrAdvMonthEnd(today())||today():today()}" onchange="hrqSyncInst()"></label>
      <label class="fld"><span>تاريخ نهاية السلفة</span><input class="inp" id="hrqInstEnd" disabled></label>
    </div>
    <div style="font-size:11px;color:#78540a;margin-top:6px">قسط واحد = سداد مرة واحدة الشهر الجاي. ولو عدد كبير، النظام بيحسب القيمة أوتوماتيك.</div>
  </div>
  <div class="chip warn" style="display:block;margin-top:8px">طلب فقط: لا قيد ولا صرف. بعد الاعتماد بيظهر «بانتظار الصرف»، وربطه بشاشة الصرف النقدي مؤجَّل لحد ما نحدده.</div>`,()=>{
    if(!can("hrAdvances","add")){ toast("لا تملك صلاحية الإضافة",true); return false; }
    const amt=+document.querySelector("#hrqAmt").value||0, dt=document.querySelector("#hrqDate").value, src=document.querySelector("#hrqSrc").value, code=document.querySelector("#hrqSrcName").value;
    if(!(amt>0)){ toast("المبلغ يجب أن يكون أكبر من صفر",true); return false; }
    if(!dt||isNaN(new Date(dt).getTime())){ toast("التاريخ غير صحيح",true); return false; }
    if(!code){ toast("اختر الخزنة أو العهدة",true); return false; }
    if(!hrAdvSourceChoices(src).some(x=>x.code===code)){ toast("الجهة دي خارج صلاحياتك",true); return false; }
    { const _lm=hrAdvLimitCheck(document.querySelector("#hrqEmp").value,amt); if(_lm){ toast(_lm,true); return false; } }
    const nm=(hrAdvSourceChoices(src).find(x=>x.code===code)||{}).name||"";
    const _t=(state.hrAdvTypes||[]).find(x=>x.id===document.querySelector("#hrqType").value);
    const rec={id:hrNewId("ha"),status:"requested",empId:document.querySelector("#hrqEmp").value,date:dt,amount:amt,source:src,sourceCode:code,sourceName:code+(nm?" — "+nm:""),sourceAccountId:"",accountId:(_t&&_t.accountId)||"",accountCode:(_t&&_t.accountCode)||"",accountName:(_t&&_t.accountName)||"",advTypeId:_t?_t.id:"",advTypeNo:_t?_t.no:"",advTypeName:_t?_t.name:"",note:document.querySelector("#hrqNote").value.trim(),requestedBy:(curU()||{}).no||null,requestedByName:((curU()||{}).name)||"",requestedAt:new Date().toISOString(),appr:{status:"pending",level:0,log:[{act:"submit",by:((curU()||{}).no)||null,name:((curU()||{}).name)||"",at:new Date().toISOString()}]}};
    /* إنشاء جدول الأقساط — إلزامي (الحد الأدنى قسط واحد) */
    {
      const n=Math.max(1,+(document.querySelector("#hrqInstN")||{}).value||1);
      const per=+(document.querySelector("#hrqInstAmt")||{}).value||Math.round((amt/n)*100)/100;
      const st=(document.querySelector("#hrqInstStart")||{}).value||dt;
      if(!st){ toast("حدد تاريخ بداية الخصم",true); return false; }
      if(n<1){ toast("عدد الأقساط يجب أن يكون 1 على الأقل",true); return false; }
      const monthsFor=(start,count)=>{const out=[];let [y,m]=start.split("-").map(x=>+x);for(let i=0;i<count;i++){out.push(y+"-"+String(m).padStart(2,"0"));m++;if(m>12){m=1;y++;}}return out;};
      const months=monthsFor(st.slice(0,7)+"-01",n);
      rec.installments=months.map((mo,i)=>{
        const base=Math.round(per*100)/100;
        const amount=i===n-1?Math.round((amt-base*(n-1))*100)/100:base;
        return {month:mo,amount,deductedRun:""};
      });
      rec.instCount=n; rec.instAmount=per; rec.instStart=st;
    }
    state.hrAdvances.push(rec); saveState(); igSyncPushBg("hrAdvances",rec); hrAudit("adv_request","طلب سلفة للموظف "+hrEmpName(rec.empId)+" بمبلغ "+fmt(rec.amount)); toast("تم تسجيل طلب السلفة، بانتظار الاعتماد"); go("hrAdvances"); return true; });
  window._hrReqSwap();
}
function hrAdvDecide(id,st){
  if(!can("hrApprovals","post")){ toast("لا تملك صلاحية الاعتماد",true); return; }
  const a=(state.hrAdvances||[]).find(x=>x.id===id); if(!a||a.status!=="requested") return;
  if(a.requestedBy!=null&&(curU()||{}).no===a.requestedBy&&!isAdmin()){ toast("مقدّم الطلب لا يعتمد طلبه بنفسه",true); return; }
  a.status=st; a.decidedBy=(curU()||{}).no||null; a.decidedAt=new Date().toISOString(); saveState(); igSyncPushBg("hrAdvances",a); hrAudit(st==="approved"?"adv_approve":"adv_reject",(st==="approved"?"اعتماد":"رفض")+" طلب سلفة "+hrEmpName(a.empId)+" بمبلغ "+fmt(a.amount));
  toast(st==="approved"?"اتعتمد الطلب، بانتظار الصرف":"اترفض الطلب"); go("hrAdvances");
}
async function hrAdvForm(){
  if(!isAdmin()){ toast("السلفة المباشرة (بدون دورة طلب واعتماد) للمدير فقط — استخدم «طلب سلفة»",true); return; }
  if(typeof mdAccEnsure==="function"){ try{ await mdAccEnsure(); }catch(_){ } }
  const accs=(typeof glState!=="undefined"?(glState.accounts||[]):[]);
  const leaves=accs.filter(a=>a&&(a.account_code||a.code)&&a.is_group!==true&&a.allow_posting!==false&&a.is_active!==false);
  window._haTypeAccSync=()=>{
    try{
      const el=document.getElementById("haTypeAcc"); if(!el) return;
      const id=(document.querySelector("#haType")||{}).value||"";
      const t=(state.hrAdvTypes||[]).find(x=>String(x.id)===String(id))||null;
      if(!t){ el.textContent="الحساب بيتحدد أوتوماتيك من نوع السلفة"; el.style.color="var(--text-dim)"; return; }
      if(!t.accountId){ el.textContent="⚠️ نوع السلفة «"+(t.name||t.no||"")+"» مش مربوط بحساب — اربطه من شاشة «أرقام السلف»"; el.style.color="var(--danger,#d6403a)"; return; }
      el.textContent="الحساب (أوتوماتيك): "+(t.accountCode?t.accountCode+" — ":"")+(t.accountName||""); el.style.color="var(--gold-text)";
    }catch(e){}
  };
  window._hrAdvSwap=()=>{
    const sel=document.querySelector("#haSrc"), el=document.querySelector("#haSrcName"); if(!el) return;
    const kind=sel?sel.value:"cash";
    // العهد مصدرها custody_accounts (نفس شاشة تكويد العهد) — مش state.custodyCodes
    if(kind==="custody" && typeof custodyCache!=="undefined" && !custodyCache.loaded){
      try{ custodyLoad().then(()=>{ try{ window._hrAdvSwap(); }catch(_){ } }).catch(()=>{ }); }catch(_){ }
    }
    const accOf=(x=>(x&&x.accountId)||"");   // hrAdvSourceChoices بترجّع accountId مع كل بند
    const list=hrAdvSourceChoices(kind);
    el.innerHTML=list.map(x=>{ const acc=accOf(x); return `<option value="${escapeHtml(String(x.code))}" data-acc="${escapeHtml(String(acc))}">${escapeHtml(String(x.code)+" — "+(x.name||""))}${acc?"":" (غير مربوط بحساب)"}</option>`; }).join("")||'<option value="">— لا توجد —</option>';
  };
  openModal("سلفة جديدة",`
  <div class="ha-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px">
    <label class="fld"><span>نوع السلفة *</span><select class="inp" id="haType" onchange="try{_haTypeAccSync()}catch(e){}"><option value="">— اختر نوع السلفة —</option>${(state.hrAdvTypes||[]).map(t=>`<option value="${escapeHtml(String(t.id))}">${escapeHtml((t.no||"")+" — "+(t.name||""))}</option>`).join("")}</select></label>
    <div id="haTypeAcc" style="grid-column:1/-1;font-size:11.5px;color:var(--text-dim);margin:-4px 2px 0">الحساب بيتحدد أوتوماتيك من نوع السلفة</div>
    <label class="fld"><span>الموظف</span><select class="inp" id="haEmp">${(state.hrEmployees||[]).map(e=>`<option value="${e.id}">${escapeHtml(e.name)}</option>`).join("")}</select></label>
    <label class="fld"><span>التاريخ</span><input class="inp" id="haDate" type="date" value="${today()}"></label>
    <label class="fld"><span>المبلغ</span><input class="inp" id="haAmt" type="number" step="any" min="0" value="" oninput="try{haSyncInst()}catch(e){}"></label>
    <label class="fld"><span>المصدر</span><select class="inp" id="haSrc" onchange="hrAdvSrcSwap()"><option value="cash">خزينة</option><option value="bank">بنك</option><option value="custody">عهدة</option></select></label>
    <label class="fld"><span>الخزنة / البنك / العهدة</span><select class="inp" id="haSrcName"></select></label>
    <label class="fld" style="grid-column:1/-1"><span>البيان</span><input class="inp" id="haNote"></label>
  </div>
  <div style="margin-top:14px;padding:12px;background:#fffbea;border:1.5px solid #e6c36b;border-radius:10px">
    <div style="font-weight:800;color:#78540a;margin-bottom:10px;font-size:13px">📅 جدولة الأقساط <span style="font-weight:600;font-size:11px;color:#a67c00">(إلزامي — القسط بيتخصم من الراتب الشهري)</span></div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px">
      <label class="fld"><span>عدد الأقساط *</span><input class="inp" id="haInstN" type="number" min="1" max="60" step="1" value="1" onchange="haSyncInst()"></label>
      <label class="fld"><span>قيمة القسط *</span><input class="inp" id="haInstAmt" type="number" min="0" step="0.01" oninput="haSyncInst(true)"></label>
      <label class="fld"><span>تاريخ بداية الخصم *</span><input class="inp" id="haInstStart" type="date" value="${(typeof hrAdvMonthEnd==='function'?hrAdvMonthEnd(today())||today():today())}" onchange="haSyncInst()"></label>
      <label class="fld"><span>تاريخ نهاية السلفة</span><input class="inp" id="haInstEnd" disabled></label>
    </div>
    <div style="font-size:11px;color:#78540a;margin-top:6px">قسط واحد = سداد مرة واحدة الشهر الجاي. ولو عدد كبير، النظام بيحسب القيمة أوتوماتيك.</div>
  </div>
  <div style="margin-top:10px;padding:10px 12px;background:#f0f6ff;border:1.5px solid #b8d2f0;border-radius:10px">
    <div style="font-weight:800;color:#1e40af;margin-bottom:6px;font-size:13px">👥 الضامن (اختياري)</div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px">
      <label class="fld"><span>الضامن 1</span><select class="inp" id="haGuar1"><option value="">— بدون —</option>${(state.hrEmployees||[]).map(e=>`<option value="${e.id}">${escapeHtml(e.name)}</option>`).join("")}</select></label>
      <label class="fld"><span>الضامن 2</span><select class="inp" id="haGuar2"><option value="">— بدون —</option>${(state.hrEmployees||[]).map(e=>`<option value="${e.id}">${escapeHtml(e.name)}</option>`).join("")}</select></label>
    </div>
  </div>
  <div class="chip warn" style="display:block;margin-top:8px">لا يُنشأ قيد عند الحفظ — الترحيل يتم بزر «ترحيل في النظامين» بعد المراجعة، ويتطلب مصدرًا مربوطًا بحساب</div>`,()=>{
    if(!can("hrAdvances","add")){ toast("لا تملك صلاحية الإضافة",true); return false; }
    const amt=+document.querySelector("#haAmt").value||0, dt=document.querySelector("#haDate").value;
    if(!(amt>0)){ toast("المبلغ يجب أن يكون أكبر من صفر",true); return false; }
    if(!dt||isNaN(new Date(dt).getTime())){ toast("التاريخ غير صحيح",true); return false; }
    { const _lm=hrAdvLimitCheck(document.querySelector("#haEmp").value,amt); if(_lm){ toast(_lm,true); return false; } }
    const _tId=(document.querySelector("#haType")||{}).value||"";
    const _t=(state.hrAdvTypes||[]).find(x=>String(x.id)===String(_tId))||null;
    if(!_t){ toast("اختر نوع السلفة أولاً",true); return false; }
    if(!_t.accountId){ toast("نوع السلفة «"+(_t.name||_t.no||"")+"» مش مربوط بحساب — اربطه من شاشة «أرقام السلف» الأول",true); return false; }
    const srcSel=document.querySelector("#haSrcName");
    { const _sk=((document.querySelector("#haSrc")||{}).value||""), _sv=srcSel?String(srcSel.value||"").trim():"";
      if(!_sv){ toast("اختر "+(_sk==="custody"?"العهدة":_sk==="bank"?"البنك":"الخزنة")+" — المصدر مينفعش يكون فاضي",true); return false; } }
    const srcOpt=srcSel.selectedOptions[0];
    const _haRec={id:hrNewId("ha"),empId:document.querySelector("#haEmp").value,date:dt,amount:amt,
      source:document.querySelector("#haSrc").value,sourceCode:srcSel.value,sourceName:srcOpt?srcOpt.textContent.replace(/\s*\(غير مربوط بحساب\)\s*$/,""):"",sourceAccountId:srcOpt?(srcOpt.dataset.acc||""):"",
      accountId:_t.accountId||"",accountCode:_t.accountCode||"",accountName:_t.accountName||"",
      advTypeId:_t.id,advTypeNo:_t.no||"",advTypeName:_t.name||"",
      guarantor1Id:(document.querySelector("#haGuar1")||{}).value||"",
      guarantor2Id:(document.querySelector("#haGuar2")||{}).value||"",
      note:document.querySelector("#haNote").value.trim()};
    /* إنشاء جدول الأقساط — إلزامي (الحد الأدنى قسط واحد) */
    {
      const n=Math.max(1,+(document.querySelector("#haInstN")||{}).value||1);
      const per=+(document.querySelector("#haInstAmt")||{}).value||Math.round((amt/n)*100)/100;
      const st=(document.querySelector("#haInstStart")||{}).value||dt;
      if(!st){ toast("حدد تاريخ بداية الخصم",true); return false; }
      if(n<1){ toast("عدد الأقساط يجب أن يكون 1 على الأقل",true); return false; }
      const monthsFor=(start,count)=>{const out=[];let [y,m]=start.split("-").map(x=>+x);for(let i=0;i<count;i++){out.push(y+"-"+String(m).padStart(2,"0"));m++;if(m>12){m=1;y++;}}return out;};
      const months=monthsFor(st.slice(0,7)+"-01",n);
      _haRec.installments=months.map((mo,i)=>{
        const base=Math.round(per*100)/100;
        /* القسط الأخير يستقبل الـrounding delta */
        const amount=i===n-1?Math.round((amt-base*(n-1))*100)/100:base;
        return {month:mo,amount,deductedRun:""};
      });
      _haRec.instCount=n; _haRec.instAmount=per; _haRec.instStart=st;
    }
    const _post=!!window.__haPost; window.__haPost=false;
    state.hrAdvances.push(_haRec);
    /* gz73: محاولة الرفع + نسخة معلّقة قبل أي صرف — السجل ما يضيعش لو الصرف انقطع أو الرفع فشل */
    try{ igSyncPushBg("hrAdvances",_haRec); }catch(_){ }
    saveState(); hrAudit("adv_direct","سلفة مباشرة (مدير) للموظف "+hrEmpName(_haRec.empId)+" بمبلغ "+fmt(_haRec.amount));
    hrAdvAutoDisburse(_haRec,{post:_post});
    return true; });
  setTimeout(()=>{ try{
    const f=document.querySelector("#modalBackdrop .mfoot");
    if(f&&!f.querySelector("#haSavePost")){ const b=document.createElement("button"); b.type="button"; b.id="haSavePost"; b.className="btn ghost"; b.textContent="حفظ وترحيل الحركة";
      b.onclick=()=>{ window.__haPost=true; confirmModal(); }; f.insertBefore(b,f.firstChild); }
    try{ igModalFootSync(); }catch(_){}
  }catch(_){ } },0);
  hrAdvSrcSwap();
}
function hrAdvSrcSwap(){ if(window._hrAdvSwap) window._hrAdvSwap(); }

/* مساعدات الأقساط في شاشة السلفة المباشرة (إلزامية الآن — بدون toggle) */
window.haToggleInst=function(){ /* kept for backward-compat */ try{ haSyncInst(); }catch(_){} };
window.haSyncInst=function(fromAmt){
  const amt=+(document.querySelector("#haAmt")||{}).value||0;
  const nEl=document.querySelector("#haInstN"), aEl=document.querySelector("#haInstAmt"), sEl=document.querySelector("#haInstStart"), eEl=document.querySelector("#haInstEnd");
  if(!nEl||!aEl) return;
  let n=Math.max(1,Math.round(+nEl.value||1));
  if(fromAmt){
    const per=+aEl.value||0;
    if(per>0&&amt>0){ n=Math.max(1,Math.ceil(amt/per)); nEl.value=n; }
  } else {
    const per=Math.round((amt/n)*100)/100;
    aEl.value=per||"";
  }
  /* احسب تاريخ النهاية = بداية + (n-1) شهر */
  if(sEl&&eEl&&sEl.value){
    const [yy,mm,dd]=sEl.value.split("-").map(x=>+x);
    let y=yy, m=mm+(n-1); while(m>12){m-=12;y++;}
    eEl.value=y+"-"+String(m).padStart(2,"0")+"-"+String(dd||1).padStart(2,"0");
  }
};
/* مساعدات الأقساط في شاشة طلب السلفة (إلزامية الآن — بدون toggle) */
window.hrqToggleInst=function(){ /* kept for backward-compat */ try{ hrqSyncInst(); }catch(_){} };
window.hrqSyncInst=function(fromAmt){
  const amt=+(document.querySelector("#hrqAmt")||{}).value||0;
  const nEl=document.querySelector("#hrqInstN"), aEl=document.querySelector("#hrqInstAmt"), sEl=document.querySelector("#hrqInstStart"), eEl=document.querySelector("#hrqInstEnd");
  if(!nEl||!aEl) return;
  let n=Math.max(1,Math.round(+nEl.value||1));
  if(fromAmt){
    const per=+aEl.value||0;
    if(per>0&&amt>0){ n=Math.max(1,Math.ceil(amt/per)); nEl.value=n; }
  } else {
    const per=Math.round((amt/n)*100)/100;
    aEl.value=per||"";
  }
  if(sEl&&eEl&&sEl.value){
    const [yy,mm,dd]=sEl.value.split("-").map(x=>+x);
    let y=yy, m=mm+(n-1); while(m>12){m-=12;y++;}
    eEl.value=y+"-"+String(m).padStart(2,"0")+"-"+String(dd||1).padStart(2,"0");
  }
};
let hrAdvPosting=false;
/* removed:hrAdvPostSrcRef */


/* ---- تشغيل الرواتب الشهرية (احتساب مبدئي من بنود الراتب الثابتة + المكافآت/الجزاءات المعتمدة) ---- */
if(!state.hrPayrollRuns) state.hrPayrollRuns=[];
if(!state.hrPayPeriods) state.hrPayPeriods=[];
hrPendMerge();   /* استرجاع السجلات المعلّقة من الجلسة السابقة (لو فيه) */
/* بعد resetAll/importData (اللي بيستبدلوا state كله): نرجّع مصفوفات HR الفاضية (عشان state.hrEmployees.length وغيرها ما تكسرش)، ونفرض مزامنة جديدة من السيرفر بدل ما الشاشة تعرض فاضي وتعتبره «متزامن» */
function hrAfterStateReplace(){
  Object.keys(IG_SYNC_TABLES).concat(HR_CATALOGS.map(d=>d.key)).forEach(k=>{ if(!Array.isArray(state[k])) state[k]=[]; });
  hrSynced=false; conSynced=false; hrSyncErr=""; conSyncErr=""; hrPendMerge();
}
let hrPayMonth=today().slice(0,7);
let hrPayPeriodSel="";
function hrPaySelPeriod(){ return (state.hrPayPeriods||[]).find(p=>p.id===hrPayPeriodSel)||null; }
function hrDmy(d){ const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(d||""); return m?m[3]+"/"+m[2]+"/"+m[1]:(d||""); }
function hrPayPeriodDays(id,el){
  const p=(state.hrPayPeriods||[]).find(x=>x.id===id); if(!p) return;
  if(!can("hrPayPeriods","edit")&&!can("hrPayPeriods","add")){ toast("لا تملك صلاحية التعديل",true); el.value=hrPerDays(p)||""; return; }
  if(p.status==="closed"){ toast("الفترة مقفولة — افتحها الأول",true); el.value=hrPerDays(p)||""; return; }
  const v=String(el.value||"").trim(), d=v===""?0:Math.round(+v);
  if(v!==""&&!(d>=1&&d<=31)){ toast("عدد الأيام لازم يكون من 1 لـ 31",true); el.value=hrPerDays(p)||""; return; }
  const run=(state.hrPayrollRuns||[]).find(r=>r&&r.periodId===p.id&&(r.status==="approved"||r.status==="posted"));
  if(run){ toast("الفترة دي ليها كشف رواتب معتمد — الكشف المعتمد مش هيتغيّر",true); }
  if(d) p.days=d; else delete p.days;
  saveState(); igSyncPushBg("hrPayPeriods",p); el.value=d||""; toast(d?"عدد أيام الفترة: "+d+" يوم":"اتشال عدد الأيام — هيتحسب 30 يوم");
}
function viewHrPayPeriods(){
  const list=(state.hrPayPeriods||[]).slice().sort((a,b)=>((+b.year||0)-(+a.year||0))||((+b.no||0)-(+a.no||0)));
  return `<h2>أرقام فترات الرواتب</h2>${hrLocalNote()}
  <div class="toolbar no-print"><button class="btn primary" onclick="hrPayPeriodForm()">+ فترة جديدة</button></div>
  <div class="card" style="overflow:auto"><table><thead><tr><th>رقم الفترة</th><th>السنة</th><th>من تاريخ</th><th>إلى تاريخ</th><th>عدد الأيام</th><th>الحالة</th><th></th></tr></thead><tbody>
  ${list.map(p=>`<tr><td>${escapeHtml(String(p.no||""))}</td><td>${escapeHtml(String(p.year||""))}</td><td>${escapeHtml(hrDmy(p.startDate))}</td><td>${escapeHtml(hrDmy(p.endDate))}</td><td class="hr-pp-days"><input class="inp" type="number" min="1" max="31" step="1" inputmode="numeric" style="width:78px;text-align:center" placeholder="30" value="${hrPerDays(p)||""}" ${p.status==="closed"?'disabled title="الفترة مقفولة"':""} onchange="hrPayPeriodDays('${escapeAttr(p.id)}',this)"></td><td>${p.status==="closed"?'<span class="chip bad">مقفولة</span>':'<span class="chip ok">مفتوحة</span>'}</td>
  <td class="no-print" style="white-space:nowrap"><button class="btn ghost sm" onclick="hrPayPeriodToggle('${escapeAttr(p.id)}')">${p.status==="closed"?"فتح":"إقفال"}</button> <button class="btn ghost sm" onclick="hrPayPeriodAudit('${escapeAttr(p.id)}')">السجل</button> <button class="btn ghost sm" onclick="hrPayPeriodForm('${escapeAttr(p.id)}')">نسخ لسنة جديدة</button></td></tr>`).join("")||'<tr><td colspan="7">لا توجد فترات — اضغط «فترة جديدة»</td></tr>'}
  </tbody></table></div><div class="muted small" style="margin-top:6px;padding:0 6px;line-height:1.7">«عدد الأيام»: تشغيل الرواتب بيحسب الشهر على العدد ده (الأجر اليومي = المرتب ÷ عدد الأيام). لو سبته فاضي بيتحسب 30 يوم.</div>`;
}
function hrPayPeriodForm(srcId){
  const src=srcId?(state.hrPayPeriods||[]).find(p=>p.id===srcId):null;
  const sh=d=>{ const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(d||""); if(!m) return d||"";
    const y=+m[1]+1, mo=+m[2]; let da=+m[3];
    const last=new Date(y,mo,0).getDate(); if(da>last) da=last;
    return y+"-"+String(mo).padStart(2,"0")+"-"+String(da).padStart(2,"0"); };
  openModal(src?"نسخ فترة لسنة جديدة":"فترة رواتب جديدة",`
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px">
    <label class="fld"><span>رقم الفترة *</span><input class="inp" id="ppNo" type="number" step="1" min="1" value="${src?escapeAttr(String(src.no||"")):""}"></label>
    <label class="fld"><span>السنة *</span><input class="inp" id="ppYear" type="number" step="1" min="2000" value="${src?escapeAttr(String((+src.year||0)+1)):""}"></label>
    <label class="fld"><span>من تاريخ *</span><input class="inp" id="ppStart" type="date" value="${src?escapeAttr(sh(src.startDate)):""}"></label>
    <label class="fld"><span>إلى تاريخ *</span><input class="inp" id="ppEnd" type="date" value="${src?escapeAttr(sh(src.endDate)):""}"></label>
    <label class="fld"><span>عدد الأيام</span><input class="inp" id="ppDays" type="number" min="1" max="31" step="1" inputmode="numeric" placeholder="فاضي = 30 يوم" value="${src&&hrPerDays(src)?hrPerDays(src):""}"></label>
  </div>`,()=>{
    if(!can("hrPayPeriods","add")){ toast("لا تملك صلاحية الإضافة",true); return false; }
    const no=document.querySelector("#ppNo").value.trim(), year=document.querySelector("#ppYear").value.trim();
    const st=document.querySelector("#ppStart").value, en=document.querySelector("#ppEnd").value;
    if(!no||!(+no>0)){ toast("رقم الفترة مطلوب",true); return false; }
    if(!year||!(+year>=2000)){ toast("السنة مطلوبة",true); return false; }
    if(!st||!en||isNaN(new Date(st))||isNaN(new Date(en))){ toast("تاريخا الفترة غير صحيحين",true); return false; }
    if(new Date(en)<new Date(st)){ toast("تاريخ النهاية قبل البداية",true); return false; }
    if((state.hrPayPeriods||[]).some(p=>String(p.no)===no&&String(p.year)===year)){ toast("نفس رقم الفترة موجود في هذه السنة",true); return false; }
    const dv=(document.querySelector("#ppDays")||{}).value; const dd=dv===""||dv==null?0:Math.round(+dv);
    if(dv!==""&&dv!=null&&!(dd>=1&&dd<=31)){ toast("عدد الأيام لازم يكون من 1 لـ 31",true); return false; }
    const rec={id:"pp"+Date.now(),no:String(+no),year:String(+year),startDate:st,endDate:en,status:"open"}; if(dd) rec.days=dd;
    state.hrPayPeriods.push(rec); saveState(); igSyncPushBg("hrPayPeriods",rec); toast("تم حفظ الفترة"); go("hrPayPeriods"); return true;
  });
}
/* ============ محرّك الرواتب v2 ============
   الاحتساب: استحقاقات ثابتة (بتناسب أيام الخدمة) + بنود متغيّرة شهريًا (مدخلات) + إضافي + مكافآت
             − تأمينات (حصة الموظف) − ضريبة كسب العمل (شرائح سنوية مُجزَّأة) − أقساط سلف − غياب − جزاءات − استقطاعات.
   كل مبلغ بيتقرّب لقرشين (0.01) قبل ما يتجمّع، فالمجاميع والقيد المحاسبي بيطلعوا متطابقين بالقرش.
   دورة التشغيل: مسودة ← معتمد (متجمّد) ← مرحّل بقيد. أي فتح/إلغاء اعتماد بيحتاج سبب وبيتسجّل في سجل المراجعة (وعلى السيرفر بترجر). */
const HR_PAYCFG_DEF={
  daysBasis:30, hoursPerDay:8, prorate:true,
  otBasisName:"أساسي", otDay:1.25, otNight:1.5, otRest:2, absMult:1,
  insOn:true, insEmpPct:11, insCoPct:18.75, insMin:2700, insMax:16700,
  taxOn:true, taxExempt:20000,
  taxBr:[[40000,0],[55000,10],[70000,15],[200000,20],[400000,22.5],[1200000,25],[0,27.5]],
  acc:{expense:"",insExpense:"",insPayable:"",taxPayable:"",netPayable:"",otherDed:"",advance:""}
};
function hrPayCfgRec(){ return (state.hrPayCfg||[]).slice().sort((a,b)=>String(a.id).localeCompare(String(b.id)))[0]||null; }
function hrPayCfg(){
  const r=hrPayCfgRec(), c=Object.assign({},HR_PAYCFG_DEF,(r&&r.cfg)||{});
  c.acc=Object.assign({},HR_PAYCFG_DEF.acc,(r&&r.cfg&&r.cfg.acc)||{});
  if(!Array.isArray(c.taxBr)||!c.taxBr.length) c.taxBr=HR_PAYCFG_DEF.taxBr;
  return c;
}
function hrR2(x){ return igR2(x); }
function hrDayN(s){ const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(s||"")); return m?Date.UTC(+m[1],+m[2]-1,+m[3])/864e5:NaN; }
function hrDaysBetween(a,b){ const x=hrDayN(a), y=hrDayN(b); return (isNaN(x)||isNaN(y)||y<x)?0:(y-x+1); }
function hrPayRange(month,period){
  if(period&&period.startDate&&period.endDate) return {start:period.startDate,end:period.endDate};
  const m=/^(\d{4})-(\d{2})$/.exec(month||""); if(!m) return {start:"",end:""};
  const last=new Date(+m[1],+m[2],0).getDate();
  return {start:month+"-01",end:month+"-"+String(last).padStart(2,"0")};
}
function hrAnnualTax(t,br){
  let tax=0, prev=0;
  for(const b of br){ const cap=b[0]>0?b[0]:Infinity; if(t>prev) tax+=(Math.min(t,cap)-prev)*b[1]/100; prev=cap; if(t<=cap) break; }
  return tax;
}
/* مدخلات الشهر (بنود متغيّرة / إضافي / غياب): سجلات في hr_moves بـ page="hrPayInput" */
function hrPayInputsFor(empId,range){
  return (state.hrMoves||[]).filter(m=>m&&m.page==="hrPayInput"&&m.empId===empId&&m.status==="approved"&&String(m.date||"")>=range.start&&String(m.date||"")<=range.end);
}
/* السلف: بتتخصم بس لو اتصرفت فعلًا (مش بمجرد الاعتماد) */
function hrAdvBase(a){ if(+a.disbursedTotal>0) return +a.disbursedTotal; if(a.status==="disbursed"||a.postedEntryNo) return +a.amount||0; return 0; }
/* r10: أيام الشهر على أساس 30 يوم ثابت (أي شهر = 30 يوم، يوم 31 مش بيتحسب، وآخر فبراير = يوم 30) */
function hrD30(s,isEnd){ const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(s||"")); if(!m) return NaN; let d=Math.min(+m[3],30); if(isEnd){ const last=new Date(+m[1],+m[2],0).getDate(); if(+m[3]>=last) d=30; } return ((+m[1])*12+(+m[2]))*30+d; }
function hrDays30(a,b){ const x=hrD30(a,false), y=hrD30(b,true); return (isNaN(x)||isNaN(y)||y<x)?0:(y-x+1); }
function hrPerDays(p){ const d=p?Math.round(+p.days):0; return (d>0&&d<=31)?d:0; }
function hrPayDays(cfg,a,b){ return (+cfg.daysBasis===30)?hrDays30(a,b):hrDaysBetween(a,b); }
/* r10: الموظف بيدخل الكشف لو مدة خدمته داخلة في تاريخ الفترة — مش لازم يكون متعيّن على رقم فترة بعينها (الفترات شهرية) */
function hrPayEmpsFor(range){ return (state.hrEmployees||[]).filter(e=>e&&(!e.hireDate||!range.end||e.hireDate<=range.end)&&(!e.termDate||!range.start||e.termDate>=range.start)); }
function hrPayCompute(month,period){
  const cfg=hrPayCfg(), range=hrPayRange(month,period), perDays=hrPerDays(period), pDays=perDays||hrPayDays(cfg,range.start,range.end)||cfg.daysBasis, dBase=perDays||cfg.daysBasis;
  const out=[]; out.excluded=[];
  hrPayEmpsFor(range).forEach(e=>{
    const warns=[], items=e.salaryItems||[];
    const hs=(e.hireDate&&e.hireDate>range.start)?e.hireDate:range.start;
    const he=(e.termDate&&e.termDate<range.end)?e.termDate:range.end;
    const _susp=Math.min(hrSuspDays(e.id,hs,he),perDays?hrDaysBetween(hs,he):hrPayDays(cfg,hs,he));
    /* r11: لو الفترة ليها «عدد أيام» مكتوب: الموظف الكامل = عدد الأيام ده، واللي اتعيّن/ساب في النص بيتخصم منه الأيام اللي ما اشتغلهاش */
    const worked=perDays?Math.max(0,perDays-Math.max(0,hrDaysBetween(range.start,range.end)-hrDaysBetween(hs,he))-_susp):Math.min(pDays,Math.max(0,hrPayDays(cfg,hs,he)-_susp));
    if(worked<=0){ out.excluded.push(e.name||""); return; }
    const factor=cfg.prorate?Math.min(1,worked/pDays):1;
    if(factor<1) warns.push("شهر جزئي: "+worked+" من "+pDays+" يوم");
    if(_susp>0) warns.push("إيقاف بدون راتب "+_susp+" يوم"+(cfg.prorate?"":" — لم يُخصم لأن التقسيم النسبي للشهر الجزئي مقفول في إعدادات الاحتساب"));
    const earnFull=items.filter(i=>i.kind!=="ded"&&i.fixed).reduce((t,i)=>t+(+i.value||0),0);
    const fixEarn=hrR2(earnFull*factor);
    /* r12: قيمة كل بند لوحده (عشان إعداد القيد يربط حساب ببند). مجموع البنود الثابتة = fixEarn بالظبط */
    const itE={}, itD={}; let _big=null, _sum=0;
    items.filter(i=>i.kind!=="ded"&&i.fixed&&(+i.value||0)).forEach(i=>{ const v=hrR2((+i.value||0)*factor), k=i.name||"بند"; itE[k]=hrR2((itE[k]||0)+v); _sum=hrR2(_sum+v); if(!_big||Math.abs(itE[k])>Math.abs(itE[_big])) _big=k; });
    if(_big&&_sum!==fixEarn) itE[_big]=hrR2(itE[_big]+fixEarn-_sum);
    const itF=Object.assign({},itE);   /* pa1: البنود الثابتة بس (أساسي/بدلات) قبل ما المتغيّر يتضاف — للعرض والطباعة */
    items.filter(i=>i.kind==="ded"&&i.fixed&&(+i.value||0)).forEach(i=>{ const k=i.name||"بند"; itD[k]=hrR2((itD[k]||0)+(+i.value||0)); });
    const fixDed=hrR2(items.filter(i=>i.kind==="ded"&&i.fixed).reduce((t,i)=>t+(+i.value||0),0));
    const inp=hrPayInputsFor(e.id,range);
    let varEarn=0, varDed=0;
    items.filter(i=>!i.fixed).forEach(it=>{
      const hit=inp.filter(m=>m.kind==="var"&&m.itemName===it.name);
      if(!hit.length){ warns.push("بند متغيّر «"+(it.name||"")+"» لم تُدخل له قيمة"); return; }
      const v=hit.reduce((t,m)=>t+(+m.amount||0),0);
      if(it.kind==="ded") varDed+=v; else varEarn+=v;
      const _k=it.name||"بند", _m=it.kind==="ded"?itD:itE; _m[_k]=hrR2((_m[_k]||0)+v);
    });
    varEarn=hrR2(varEarn); varDed=hrR2(varDed);
    let ot=0; const otIn=inp.filter(m=>m.kind==="ot");
    if(otIn.length){
      if(e.stopOvertime) warns.push("الوقت الإضافي موقوف للموظف — اتجاهلت مدخلات الإضافي");
      else{
        const bi=items.filter(i=>i.kind!=="ded"&&i.fixed&&i.name===cfg.otBasisName).reduce((t,i)=>t+(+i.value||0),0);
        const basis=bi>0?bi:earnFull; if(!(bi>0)) warns.push("لا يوجد بند «"+cfg.otBasisName+"» — الإضافي اتحسب على إجمالي الاستحقاقات الثابتة");
        const hr=basis/(dBase*cfg.hoursPerDay);
        otIn.forEach(m=>{ const mu=m.otType==="night"?cfg.otNight:(m.otType==="rest"?cfg.otRest:cfg.otDay); ot+=(+m.qty||0)*hr*mu; });
      }
    }
    ot=hrR2(ot);
    const absDays=inp.filter(m=>m.kind==="abs").reduce((t,m)=>t+(+m.qty||0),0);
    if(absDays>worked) warns.push("أيام الغياب ("+absDays+") أكبر من أيام الخدمة ("+worked+")");
    const absDed=hrR2(absDays*(earnFull/dBase)*cfg.absMult);
    const mv=(state.hrMoves||[]).filter(m=>m&&m.empId===e.id&&m.status==="approved"&&String(m.date||"")>=range.start&&String(m.date||"")<=range.end);
    const rewards=hrR2(mv.filter(m=>m.page==="hrRewards").reduce((t,m)=>t+(+m.amount||0),0));
    const pens=hrR2(mv.filter(m=>m.page==="hrPenalties").reduce((t,m)=>t+(+m.amount||0),0));
    const gross=hrR2(fixEarn+varEarn+ot+rewards);
    let insEmp=0, insCo=0;
    if(cfg.insOn&&e.deductIns!==false&&(+e.insSalary>0)&&hrInsActive(e,range,warns)){
      const _ic=hrInsFor(cfg,e); let b=+e.insSalary;
      if(_ic.insMin>0&&b<_ic.insMin){ warns.push("أجر التأمينات أقل من الحد الأدنى — احتُسب على "+_ic.insMin); b=_ic.insMin; }
      if(_ic.insMax>0&&b>_ic.insMax) b=_ic.insMax;
      insEmp=hrR2(b*_ic.insEmpPct/100); insCo=hrR2(b*_ic.insCoPct/100);
    }else if(cfg.insOn&&e.deductIns!==false&&e.insNo&&!(+e.insSalary>0)) warns.push("له رقم تأمينات لكن أجر التأمينات صفر — ما اتحسبتش تأمينات");
    if(insEmp>0&&items.some(i=>i.kind==="ded"&&/تأمين/.test(i.name||""))) warns.push("عنده بند استقطاع يدوي باسم تأمينات — قد يتكرر مع حساب التأمينات التلقائي");
    let tax=0;
    if(cfg.taxOn&&e.deductTax!==false){
      const base=Math.max(0,gross-absDed-insEmp), eq=factor>0?base/factor:0, annual=Math.max(0,eq*12-cfg.taxExempt);
      if(annual>600000) warns.push("الدخل السنوي الخاضع فوق 600 ألف — إلغاء الشرائح الأدنى غير مُطبَّق، راجع المحاسب");
      tax=hrR2(hrAnnualTax(annual,cfg.taxBr)/12*factor);
    }
    let adv=0; const insts=[];
    const _apol=(typeof hrAdvPolicy==="function"?hrAdvPolicy():{maxDedPct:0});
    const _other=hrR2(insEmp+tax+absDed+pens+fixDed+varDed);
    const _cap=_apol.maxDedPct>0?Math.max(0,hrR2(gross*(_apol.maxDedPct/100)-_other)):Infinity;
    (state.hrAdvances||[]).filter(a=>a&&a.empId===e.id&&Array.isArray(a.installments)&&a.installments.length).forEach(a=>{
      const base=hrAdvBase(a); if(!(base>0)) return;
      if(a.status==="requested"||a.status==="pending") warns.push("سلفة "+fmt(+a.amount||0)+" اتصرفت ومترحّلة بس لسه حالتها «طلب» مش معتمدة — اتخصمت لأن الفلوس طلعت فعلًا");
      const _paidAll=a.installments.reduce((t,i)=>t+hrAdvPaid(i),0);
      let room=hrR2(base-_paidAll-hrAdvRepaid(a));
      a.installments.filter(i=>hrAdvInstRemain(i)>0&&String(i.month)<=month).sort((x,y)=>String(x.month).localeCompare(String(y.month))||(x.no-y.no)).forEach(i=>{
        const want=hrAdvInstRemain(i);
        if(want>room){ warns.push("قسط سلفة "+i.month+" ("+fmt(want)+") أكبر من المتبقي المصروف — اتأجّل"); return; }
        const pay=hrR2(Math.min(want,(_cap===Infinity?want:Math.max(0,_cap-adv))));
        if(pay<=0){ warns.push("سقف خصم السلف ("+_apol.maxDedPct+"% من الراتب) اتستهلك — قسط "+i.month+" اتأجل"); return; }
        const partial=pay<want-0.005;
        room=hrR2(room-pay); adv=hrR2(adv+pay); insts.push({advId:a.id,no:i.no,month:i.month,amount:pay,partial:partial});
        if(partial) warns.push("خصم جزئي لقسط سلفة "+i.month+": "+fmt(pay)+" من "+fmt(want)+" — الباقي يتخصم في الشهور الجاية");
        if(String(i.month)<month) warns.push("قسط سلفة متأخر من "+i.month);
      });
    });
    const ded=hrR2(insEmp+tax+adv+absDed+pens+fixDed+varDed), net=hrR2(gross-ded);
    if(net<0) warns.push("صافي سالب — لازم تعالجه قبل الاعتماد");
    out.push({empId:e.id,name:e.name,cc:e.costCenterId||"",orgId:e.orgId||"",itE,itD,itF,days:worked,pdays:pDays,fixEarn,varEarn,ot,rewards,gross,insEmp,insCo,tax,adv,absDays,absDed,pens,fixDed,varDed,ded,net,insts,warns});
  });
  return out;
}
function hrPayTotals(rows){
  const t={gross:0,ded:0,net:0,fixEarn:0,varEarn:0,ot:0,rewards:0,insEmp:0,insCo:0,tax:0,adv:0,absDed:0,pens:0,fixDed:0,varDed:0};
  (rows||[]).forEach(r=>{ Object.keys(t).forEach(k=>{ t[k]=hrR2(t[k]+(+r[k]||0)); }); });
  return t;
}
/* pa1: تفصيل الاستحقاق الثابت (الأساسي + كل بدل) لكل صف — مجموعه = fixEarn بالظبط.
   الصفوف القديمة من غير itF: بناخد من itE البنود الثابتة في ملف الموظف، والفرق (لو فيه) يروح «بنود ثابتة أخرى». */
const HR_FIX_OTHER="بنود ثابتة أخرى";
function hrPayFixMap(r){
  if(!r) return {};
  if(r.__fx&&r.__fxK===r.fixEarn) return r.__fx;
  const fe=hrR2(+r.fixEarn||0); let m={};
  if(r.itF&&typeof r.itF==="object") Object.keys(r.itF).forEach(k=>{ m[k]=+r.itF[k]||0; });
  else if(r.itE&&typeof r.itE==="object"){
    const e=(typeof hrEmp==="function"&&hrEmp(r.empId))||{};
    const fx=new Set((e.salaryItems||[]).filter(i=>i&&i.kind!=="ded"&&i.fixed).map(i=>i.name||"بند"));
    Object.keys(r.itE).forEach(k=>{ if(fx.has(k)) m[k]=+r.itE[k]||0; });
  }
  let sum=0; Object.keys(m).forEach(k=>{ m[k]=hrR2(m[k]); sum=hrR2(sum+m[k]); });
  const rest=hrR2(fe-sum); if(Math.abs(rest)>=0.005) m[HR_FIX_OTHER]=hrR2((m[HR_FIX_OTHER]||0)+rest);
  try{ Object.defineProperty(r,"__fx",{value:m,configurable:true,writable:true,enumerable:false}); Object.defineProperty(r,"__fxK",{value:r.fixEarn,configurable:true,writable:true,enumerable:false}); }catch(_){ }
  return m;
}
function hrPayFixCols(rows){
  const seen=[], nz={};
  (rows||[]).forEach(r=>{ const m=hrPayFixMap(r); Object.keys(m).forEach(k=>{ if(seen.indexOf(k)<0) seen.push(k); if(Math.abs(+m[k]||0)>=0.005) nz[k]=1; }); });
  const rank=k=>/أساس/.test(k)?0:(k===HR_FIX_OTHER?2:1);
  const out=seen.filter(k=>nz[k]).sort((a,b)=>rank(a)-rank(b)||seen.indexOf(a)-seen.indexOf(b));
  return out.length?out:["الأساسي"];
}
function hrPayFixTot(rows,cols){ const t={}; cols.forEach(k=>{ t[k]=0; }); (rows||[]).forEach(r=>{ const m=hrPayFixMap(r); cols.forEach(k=>{ t[k]=hrR2(t[k]+(+m[k]||0)); }); }); return t; }
window.hrPayFixMap=hrPayFixMap; window.hrPayFixCols=hrPayFixCols; window.hrPayFixTot=hrPayFixTot;
function hrPayHash(rows){
  const s=JSON.stringify((rows||[]).map(r=>[r.empId,r.days,r.gross,r.ded,r.net,r.insEmp,r.tax,r.adv,r.absDed,(r.insts||[]).map(i=>i.advId+":"+i.no+":"+i.amount)]));
  let h=5381; for(let i=0;i<s.length;i++) h=((h<<5)+h+s.charCodeAt(i))|0;
  return String(h>>>0)+"-"+(rows||[]).length;
}
function hrPayRunFor(per,month){
  const r=per?(state.hrPayrollRuns||[]).find(x=>x.periodId===per.id):(state.hrPayrollRuns||[]).find(x=>x.month===month&&!x.periodId);
  /* مسودات النسخة القديمة (من غير status): لو فترتها مقفولة فهي الكشف الرسمي القديم فنعرضها متجمّدة، غير كده تعتبر مسودة وتحتاج إعادة حفظ */
  if(r&&!r.status) r.status=(per&&per.status==="closed")?"legacy":"draft";
  return r;
}
function hrHist(rec,action,extra){
  const u=(typeof curU==="function"&&curU())||{};
  rec.history=(rec.history||[]).concat([Object.assign({at:new Date().toISOString(),by:u.no!=null?u.no:null,byName:u.name||"",action},extra||{})]).slice(-60);
}
const HR_PAY_STATUS={draft:"غير معتمد",approved:"معتمد",posted:"مرحّل بقيد",legacy:"قديم (قبل نظام الاعتماد)"};
let hrPayBusy=false;
/* r10: السلفة اللي اتصرفت من العهدة بتتخصم لما حركة العهدة تترحّل بقيد. شاشة الرواتب بتحمّل حركات العهد بنفسها وتربط القيد بالسلفة، عشان الخصم ما يستناش فتح شاشة السلف */
let hrPayAdvLoading=false;
function hrPayAdvEnsure(){
  try{
    if(hrPayAdvLoading||typeof custodyLoad!=="function"||typeof window.igAdvSyncFromCustody!=="function") return;
    const need=(state.hrAdvances||[]).some(a=>a&&!a.postedEntryNo&&!(+a.disbursedTotal>0)&&a.status!=="disbursed"&&((a.custodyEntryIds||[]).length||a.custodyEntryId));
    if(!need) return;
    if(Date.now()-(window.__hrPayAdvAt||0)<60000) return;
    window.__hrPayAdvAt=Date.now(); hrPayAdvLoading=true;
    custodyLoad().then(()=>{ try{ window.igAdvSyncFromCustody(); }catch(_){ } }).catch(()=>{}).finally(()=>{ hrPayAdvLoading=false; try{ if(currentPage==="hrPayroll"){ const c=document.getElementById("content"); if(c) c.innerHTML=viewHrPayroll(); } }catch(_){ } });
  }catch(_){ hrPayAdvLoading=false; }
}
function viewHrPayroll(){
  hrPayAdvEnsure();
  const per=hrPaySelPeriod(), closed=per&&per.status==="closed", cfg=hrPayCfg();
  const run=hrPayRunFor(per,hrPayMonth), frozen=run&&(run.status==="approved"||run.status==="posted"||run.status==="legacy");
  const live=hrPayCompute(hrPayMonth,per);
  /* gz76: فلتر حالة الموظف — عرض فقط، والحفظ والاعتماد بيفضلوا على كل الموظفين */
  const _ef=(window.hrPayEmpFilter||"all");
  const _empOf=id=>(state.hrEmployees||[]).find(e=>e&&e.id===id)||null;
  const _baseRows=frozen?run.rows:live;
  const rows=(_ef==="all")?_baseRows:_baseRows.filter(r=>{ const e=_empOf(r&&r.empId); const term=!!(e&&e.termDate); return _ef==="term"?term:!term; }), tot=hrPayTotals(rows);
  const stale=run&&run.status==="draft"&&run.hash!==hrPayHash(live);
  const nWarn=rows.reduce((t,r)=>t+((r.warns||[]).length?1:0),0), nNeg=rows.filter(r=>(+r.net||0)<0).length;
  const emptyMsg=per?'لا يوجد موظفون شغّالين في تاريخ الفترة دي':'لا يوجد موظفون — أضفهم من شؤون الموظفين أولًا';
  const stChip=run?(run.status==="legacy"?'<span class="chip warn">كشف قديم محفوظ قبل نظام الاعتماد (للعرض والطباعة فقط)</span>':run.status==="posted"?`<span class="chip ok">مرحّل — قيد ${escapeHtml(String(run.entryNo||""))}</span>`:run.status==="approved"?`<span class="chip ok">معتمد ومتجمّد — صافي ${fmt(run.totals.net)}</span>`:'<span class="chip">غير معتمد — الأرقام المعروضة حيّة</span>'):'<span class="chip">معاينة حيّة — لسه ما اتعتمدش</span>';
  const c=(k,r)=>fmt(+r[k]||0);
  const _fc=hrPayFixCols(rows), _ft=hrPayFixTot(rows,_fc);   /* pa1: عمود للأساسي وعمود لكل بدل */
  return `<h2>تشغيل الرواتب الشهرية</h2>${hrLocalNote()}
  <div class="hr-pay-head no-print">
    <div class="hr-pay-filters">
    <label class="fld" style="min-width:170px"><span>الشهر</span><input class="inp" type="month" value="${hrPayMonth}" onchange="hrPayMonth=this.value;hrPayPeriodSel='';window.__igPerManual=0;document.getElementById('content').innerHTML=viewHrPayroll()"></label>
    <label class="fld" style="min-width:170px"><span>فترة الرواتب</span><select class="inp" onchange="hrPayPeriodSel=this.value;window.__igPerManual=1;if(this.value){const p=hrPaySelPeriod();if(p)hrPayMonth=String(p.startDate||'').slice(0,7);}document.getElementById('content').innerHTML=viewHrPayroll()"><option value="">— بدون فترة (كل الموظفين) —</option>${(state.hrPayPeriods||[]).map(p=>`<option value="${escapeAttr(p.id)}" ${per&&per.id===p.id?"selected":""}>${escapeHtml(String(p.no||"")+" / "+String(p.year||"")+(p.status==="closed"?" (مقفولة)":""))}</option>`).join("")}</select></label>
      <label class="fld" style="min-width:170px"><span>حالة الموظف</span><select class="inp" onchange="window.hrPayEmpFilter=this.value;document.getElementById('content').innerHTML=viewHrPayroll()"><option value="all" ${(window.hrPayEmpFilter||"all")==="all"?"selected":""}>الكل</option><option value="active" ${(window.hrPayEmpFilter||"all")==="active"?"selected":""}>على رأس العمل</option><option value="term" ${(window.hrPayEmpFilter||"all")==="term"?"selected":""}>منتهي الخدمة</option></select></label>
      <div class="hr-pay-chips">
    ${stChip}
    ${per?`<span class="chip">موظفو الفترة: ${rows.length}</span>`:""}
    ${nWarn?`<span class="chip warn">⚠ ${nWarn} موظف عليهم تنبيهات</span>`:""}
    ${(live.excluded||[]).length&&!frozen?`<span class="chip" title="${escapeAttr(live.excluded.join("، "))}">خارج مدة الخدمة: ${live.excluded.length}</span>`:""}
      </div>
    </div>
    <div class="hr-pay-actions">
      <div class="hr-pay-grp"><span class="hr-pay-grp-t">التشغيل</span><button class="btn ghost" onclick="hrPayInputsOpen()">📝 مدخلات الشهر</button></div>
      <div class="hr-pay-grp"><span class="hr-pay-grp-t">الاعتماد</span><button class="btn primary" onclick="hrPayApproveNow()" ${((!run||run.status==="draft")&&!nNeg&&rows.length)?"":"disabled"} title="يحسب الكشف من البيانات الحالية ويعتمده ويجمّده — مفيش حفظ مسودة">✔ اعتماد</button><button class="btn ghost" onclick="hrPayRevoke()" ${(run&&run.status==="approved")?"":"disabled"}>↩ إلغاء الاعتماد</button></div>
      <div class="hr-pay-grp"><span class="hr-pay-grp-t">الترحيل والطباعة</span><button class="btn primary" onclick="hrPayPostOpen()" ${(run&&run.status==="approved")?"":"disabled"}>📒 ترحيل قيد</button><button class="btn ghost" onclick="hrPayPrint()" ${run?"":"disabled"} title="الطباعة من النسخة المحفوظة فقط">🖨 طباعة كشف</button></div>
      <div class="hr-pay-grp"><span class="hr-pay-grp-t">ملفات</span><button class="btn ghost" onclick="hrPayAuditOpen()">🕘 سجل المراجعة</button><button class="btn ghost" onclick="hrPayCfgOpen()">⚙ إعدادات الاحتساب</button><button class="btn ghost" onclick="hrPayEntryOpen()">🧾 إعداد قيد الرواتب</button></div>
    </div>
  </div>
  <div class="card hr-pay-card" style="overflow:auto"><table class="hr-pay-tbl pa1"><thead><tr><th>الموظف</th><th>أيام</th>${_fc.map(k=>`<th class="pfx">${escapeHtml(k)}</th>`).join("")}<th>متغيّر</th><th>إضافي</th><th>مكافآت</th><th>إجمالي</th><th>تأمينات</th><th>ضريبة</th><th>أقساط سلف</th><th>غياب</th><th>جزاءات</th><th>استقطاعات أخرى</th><th>إجمالي الاستقطاع</th><th>الصافي</th><th>تنبيهات</th></tr></thead><tbody>
  ${rows.map(r=>`<tr${(+r.net||0)<0?' style="background:#fde8e6"':""}><td class="pnm">${escapeHtml(r.name)}</td><td class="pdy">${r.days!=null?r.days+"/"+r.pdays:"—"}</td>${_fc.map(k=>`<td class="pe pfx">${fmt(+hrPayFixMap(r)[k]||0)}</td>`).join("")}<td class="pe">${c("varEarn",r)}</td><td class="pe">${c("ot",r)}</td><td class="pe">${c("rewards",r)}</td><td class="pg">${c("gross",r)}</td><td class="pd">${c("insEmp",r)}</td><td class="pd">${c("tax",r)}</td><td class="pd">${c("adv",r)}</td><td class="pd">${c("absDed",r)}</td><td class="pd">${c("pens",r)}</td><td class="pd num">${fmt(hrR2((+r.fixDed||0)+(+r.varDed||0)))}</td><td class="pdt">${c("ded",r)}</td><td class="pn"><strong>${c("net",r)}</strong></td><td class="pw" style="font-size:11px;min-width:240px;max-width:340px;white-space:normal">${(r.warns||[]).map(w=>"⚠ "+escapeHtml(w)).join("<br>")}</td></tr>`).join("")||`<tr><td colspan="${15+_fc.length}">${emptyMsg}</td></tr>`}
  </tbody>${rows.length?`<tfoot><tr><td class="pnm"><strong>الإجمالي</strong></td><td class="pdy"></td>${_fc.map(k=>`<td class="pe pfx num">${fmt(_ft[k])}</td>`).join("")}<td class="pe num">${fmt(tot.varEarn)}</td><td class="pe num">${fmt(tot.ot)}</td><td class="pe num">${fmt(tot.rewards)}</td><td class="pg"><strong>${fmt(tot.gross)}</strong></td><td class="pd num">${fmt(tot.insEmp)}</td><td class="pd num">${fmt(tot.tax)}</td><td class="pd num">${fmt(tot.adv)}</td><td class="pd num">${fmt(tot.absDed)}</td><td class="pd num">${fmt(tot.pens)}</td><td class="pd num">${fmt(hrR2(tot.fixDed+tot.varDed))}</td><td class="pdt"><strong>${fmt(tot.ded)}</strong></td><td class="pn"><strong>${fmt(tot.net)}</strong></td><td class="pw"></td></tr></tfoot>`:""}</table></div>${rows.length?`<div class="hr-pay-coshare no-print">حصة الشركة تأمينات: <strong>${fmt(tot.insCo)}</strong></div>`:""}
  <div class="hr-pay-note"><b class="hr-pay-note-t">طريقة الاحتساب</b><div class="hr-pay-note-b">الاحتساب: الشهر ${hrPerDays(hrPaySelPeriod())?"محسوب "+hrPerDays(hrPaySelPeriod())+" يوم حسب «عدد الأيام» المكتوب في فترة الرواتب":(+cfg.daysBasis===30?"محسوب 30 يوم ثابت (حتى لو الشهر 31 أو 28 يوم)":"محسوب بأيامه الفعلية")}. استحقاقات ثابتة (بتناسب أيام الخدمة في شهر التعيين/ترك الخدمة) + مدخلات الشهر + مكافآت − تأمينات (${cfg.insEmpPct}% من أجر التأمينات بين ${cfg.insMin} و${cfg.insMax}) − ضريبة كسب العمل (شرائح سنوية، إعفاء شخصي ${fmt(cfg.taxExempt)}) − أقساط السلف المصروفة − غياب − جزاءات. كل المبالغ مقرّبة لقرشين. الكشف المعتمد متجمّد ولا يتغيّر بتغيّر البيانات بعده، والطباعة من النسخة المحفوظة فقط.</div></div>`;
}
function hrPayLockedByDate(date){
  return (state.hrPayrollRuns||[]).some(r=>r&&(r.status==="approved"||r.status==="posted")&&r.rangeStart&&String(date)>=r.rangeStart&&String(date)<=r.rangeEnd);
}
function hrPaySave(){
  if(!can("hrPayroll","add")){ toast("لا تملك صلاحية حفظ التشغيل",true); return; }
  const per=hrPaySelPeriod();
  if(per&&per.status==="closed"){ toast("الفترة مقفولة — لا يمكن الحفظ أو التعديل",true); return; }
  const old=hrPayRunFor(per,hrPayMonth);
  if(old&&old.status!=="draft"){ toast("التشغيل "+HR_PAY_STATUS[old.status]+" ومتجمّد — ألغِ الاعتماد بسبب موثّق لو محتاج تعدّل",true); return; }
  const rows=hrPayCompute(hrPayMonth,per);
  if(!rows.length){ toast(per?"لا يوجد موظفون معيّنون لهذه الفترة":"لا يوجد موظفون",true); return; }
  const range=hrPayRange(hrPayMonth,per), totals=hrPayTotals(rows), u=(typeof curU==="function"&&curU())||{};
  const rec=old?old:{id:"run"+Date.now()};
  Object.assign(rec,{month:hrPayMonth,periodId:per?per.id:"",periodName:per?(String(per.no)+" / "+String(per.year)):"",rows,totals,status:"draft",hash:hrPayHash(rows),rangeStart:range.start,rangeEnd:range.end,cfgSnap:hrPayCfg(),excluded:rows.excluded||[],savedAt:new Date().toISOString(),savedBy:u.no!=null?u.no:null});
  hrHist(rec,"save",{net:totals.net,gross:totals.gross,count:rows.length});
  if(!old) state.hrPayrollRuns.push(rec);
  saveState(); igSyncPushBg("hrPayrollRuns",rec);
  try{ audit("hr_payroll_save","حفظ مسودة رواتب "+hrPayMonth+" — صافي "+fmt(totals.net)); }catch(_){ }
  toast("تم تجهيز كشف رواتب "+hrPayMonth); go("hrPayroll");
}
async function hrPayApprove(){
  if(!can("hrPayroll","post")){ toast("لا تملك صلاحية الاعتماد",true); return; }
  if(hrPayBusy) return;
  const per=hrPaySelPeriod(), run=hrPayRunFor(per,hrPayMonth);
  if(!run||run.status!=="draft"){ toast("احفظ مسودة التشغيل أولًا",true); return; }
  const live=hrPayCompute(hrPayMonth,per);
  if(hrPayHash(live)!==run.hash){ toast("المسودة المحفوظة قديمة — تغيّرت البيانات بعد الحفظ. أعد الحفظ وراجع الأرقام ثم اعتمد",true); return; }
  if(run.rows.some(r=>(+r.net||0)<0)){ toast("فيه موظفين صافيهم سالب — عالجهم قبل الاعتماد",true); return; }
  const me=(typeof curU==="function"&&curU())||{};
  if(run.savedBy!=null&&String(run.savedBy)===String(me.no)&&!isAdmin()){ toast("من أعدّ التشغيل لا يعتمده بنفسه",true); return; }
  if(!await askConfirm("اعتماد رواتب "+(run.periodName||run.month)+" — "+run.rows.length+" موظف، صافي "+fmt(run.totals.net)+". بعد الاعتماد الكشف بيتجمّد وأقساط السلف بتتعلّم «مخصومة».",{ok:"اعتماد",danger:false})) return;
  hrPayBusy=true;
  try{
    const touched=new Set();
    run.rows.forEach(r=>(r.insts||[]).forEach(x=>{ const a=(state.hrAdvances||[]).find(y=>y.id===x.advId); const i=a&&(a.installments||[]).find(z=>z.no===x.no); if(!i||i.deductedRun) return; if(!Array.isArray(i.parts)) i.parts=[]; i.parts.push({run:run.id,amount:hrR2(x.amount),at:new Date().toISOString()}); if(hrAdvPaid(i)>=hrR2(i.amount)-0.005){ i.deductedRun=run.id; i.deductedAt=new Date().toISOString(); } touched.add(a); }));
    run.status="approved"; run.approvedBy=me.no!=null?me.no:null; run.approvedAt=new Date().toISOString();
    hrHist(run,"approve",{net:run.totals.net,gross:run.totals.gross,count:run.rows.length,hash:run.hash});
    saveState(); igSyncPushBg("hrPayrollRuns",run); touched.forEach(a=>igSyncPushBg("hrAdvances",a));
    try{ audit("hr_payroll_approve","اعتماد رواتب "+(run.periodName||run.month)+" — صافي "+fmt(run.totals.net)); }catch(_){ }
    toast("تم اعتماد التشغيل"); go("hrPayroll");
  }finally{ hrPayBusy=false; }
}
/* gz76: مفيش مسودة — الاعتماد بيجهّز اللقطة من الحساب الحالي بنفس دالة الحفظ ثم يعتمدها في نفس الخطوة */
window.hrPayApproveNow=async function(){
  if(!can("hrPayroll","post")){ toast("لا تملك صلاحية الاعتماد",true); return; }
  const per=hrPaySelPeriod(), cur=hrPayRunFor(per,hrPayMonth);
  if(cur&&(cur.status==="approved"||cur.status==="posted")){ toast("الكشف "+HR_PAY_STATUS[cur.status]+" بالفعل",true); return; }
  if(!can("hrPayroll","add")){ toast("الاعتماد محتاج صلاحية حفظ التشغيل كمان",true); return; }
  try{ hrPaySave(); }catch(e){ toast("تعذر تجهيز الكشف: "+((e&&e.message)||e),true); return; }
  const run=hrPayRunFor(per,hrPayMonth);
  if(!run||run.status!=="draft") return;   /* الحفظ فشل — رسالته ظهرت للمستخدم */
  return hrPayApprove();
};
/* إلغاء الاعتماد (بسبب موثّق): بيرجّع المسودة ويفك علامة الأقساط. ممنوع بعد الترحيل بقيد */
function hrPayRevokeRun(run,reason){
  (state.hrAdvances||[]).forEach(a=>{ let ch=false; (a.installments||[]).forEach(i=>{ if(Array.isArray(i.parts)&&i.parts.some(x=>x.run===run.id)){ i.parts=i.parts.filter(x=>x.run!==run.id); ch=true; if(hrAdvPaid(i)<hrR2(i.amount)-0.005){ delete i.deductedRun; delete i.deductedAt; } } else if(i.deductedRun===run.id){ delete i.deductedRun; delete i.deductedAt; ch=true; } }); if(ch) igSyncPushBg("hrAdvances",a); });
  run.status="draft"; delete run.approvedBy; delete run.approvedAt;
  hrHist(run,"revoke",{reason});
  saveState(); igSyncPushBg("hrPayrollRuns",run);
  try{ audit("hr_payroll_revoke","إلغاء اعتماد رواتب "+(run.periodName||run.month)+" — السبب: "+reason); }catch(_){ }
}
async function hrPayRevoke(){
  if(!can("hrPayroll","post")){ toast("لا تملك صلاحية إلغاء الاعتماد",true); return; }
  const per=hrPaySelPeriod(), run=hrPayRunFor(per,hrPayMonth);
  if(!run||run.status!=="approved"){ toast("لا يوجد تشغيل معتمد قابل للإلغاء (المرحّل بقيد لا يُلغى من هنا)",true); return; }
  if(per&&per.status==="closed"){ toast("الفترة مقفولة — افتحها أولًا بسبب موثّق من شاشة الفترات",true); return; }
  const reason=await askPrompt("سبب إلغاء الاعتماد (مطلوب ويُسجَّل في سجل المراجعة)","");
  if(!reason||!String(reason).trim()){ toast("السبب مطلوب",true); return; }
  hrPayRevokeRun(run,String(reason).trim()); toast("تم إلغاء الاعتماد — رجع مسودة"); go("hrPayroll");
}
function hrPayPrint(){
  if(!can("hrPayroll","print")){ toast("لا تملك صلاحية الطباعة",true); return; }
  const per=hrPaySelPeriod(), run=hrPayRunFor(per,hrPayMonth);
  if(!run){ toast("احفظ مسودة التشغيل أولًا — الطباعة من النسخة المحفوظة فقط عشان المطبوع يطابق المحفوظ",true); return; }
  const go2=()=>{ window.igHrPayPrintDoc(run); };
  if(run.status==="draft"&&run.hash!==hrPayHash(hrPayCompute(hrPayMonth,per))){
    askConfirm("المسودة المحفوظة تختلف عن الحساب الحالي (تغيّرت بيانات بعد الحفظ). هتتطبع المسودة المحفوظة وعليها «غير معتمدة». تكمّل؟",{ok:"اطبع المحفوظة",danger:false}).then(ok=>{ if(ok) go2(); });
  }else go2();
}
/* ---- مدخلات الشهر: بنود متغيّرة / وقت إضافي / غياب ---- */
function hrPayInputsOpen(){
  const per=hrPaySelPeriod(), range=hrPayRange(hrPayMonth,per);
  const list=(state.hrMoves||[]).filter(m=>m&&m.page==="hrPayInput"&&String(m.date||"")>=range.start&&String(m.date||"")<=range.end).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  const locked=hrPayLockedByDate(range.end);
  const kl={var:"بند متغيّر",ot:"وقت إضافي",abs:"غياب"}, ol={day:"نهاري",night:"ليلي",rest:"راحة/عطلة"};
  openModal("مدخلات الشهر — "+(per?(per.no+" / "+per.year):hrPayMonth),`
  <div class="toolbar no-print"><button type="button" class="btn primary" onclick="hrPayInputForm()" ${locked?"disabled":""}>+ مدخل جديد</button> ${locked?'<span class="chip bad">التشغيل معتمد — المدخلات مقفولة</span>':""}</div>
  <div class="card" style="overflow:auto"><table><thead><tr><th>التاريخ</th><th>الموظف</th><th>النوع</th><th>التفاصيل</th><th>القيمة</th><th>ملاحظة</th><th></th></tr></thead><tbody>
  ${list.map(m=>`<tr><td>${escapeHtml(m.date||"")}</td><td>${escapeHtml(hrEmpName(m.empId))}</td><td>${kl[m.kind]||m.kind}</td><td>${m.kind==="var"?escapeHtml(m.itemName||""):m.kind==="ot"?(ol[m.otType]||"")+" — "+fmt(m.qty)+" ساعة":fmt(m.qty)+" يوم"}</td><td>${m.kind==="var"?fmt(m.amount):"—"}</td><td>${escapeHtml(m.note||"")}</td><td>${locked?"":`<button type="button" class="btn ghost sm" onclick="hrPayInputDel('${escapeAttr(m.id)}')">حذف</button>`}</td></tr>`).join("")||'<tr><td colspan="7">لا توجد مدخلات لهذه الفترة</td></tr>'}
  </tbody></table></div>
  <div style="font-size:12px;color:var(--muted);margin-top:6px">بند «ثابت شهريًا = لا» لازم له قيمة هنا كل فترة، وإلا بيظهر تنبيه ويتحسب صفر. الإضافي بيتحسب على بند «${escapeHtml(hrPayCfg().otBasisName)}»، والغياب بيتخصم بقيمة اليومية.</div>`,()=>{ return true; });
  const okb=document.querySelector("#modalBackdrop .mfoot .btn:not(.ghost)"); if(okb) okb.style.setProperty("display","none","important");
  const cb=document.querySelector("#modalBackdrop .mfoot .btn.ghost"); if(cb) cb.textContent="إغلاق";
}
function hrPayInputForm(){
  if(!can("hrPayroll","add")){ toast("لا تملك صلاحية الإضافة",true); return; }
  const per=hrPaySelPeriod(), range=hrPayRange(hrPayMonth,per);
  const emps=hrPayEmpsFor(range);
  if(!emps.length){ toast("لا يوجد موظفون في هذه الفترة",true); return; }
  try{ closeModal(); }catch(_){ }
  window._hrPiSwap=()=>{
    const e=hrEmp(document.querySelector("#hpEmp").value), k=document.querySelector("#hpKind").value;
    const its=((e&&e.salaryItems)||[]).filter(i=>!i.fixed);
    document.querySelector("#hpItem").innerHTML=its.map(i=>`<option value="${escapeAttr(i.name)}">${escapeHtml(i.name+" ("+(i.kind==="ded"?"استقطاع":"استحقاق")+")")}</option>`).join("")||'<option value="">— لا توجد بنود متغيّرة لهذا الموظف —</option>';
    document.querySelector("#hpVarBox").style.display=k==="var"?"":"none";
    document.querySelector("#hpVarAmtBox").style.display=k==="var"?"":"none";
    document.querySelector("#hpOtBox").style.display=k==="ot"?"":"none";
    document.querySelector("#hpQtyBox").style.display=(k==="ot"||k==="abs")?"":"none";
    document.querySelector("#hpQtyLbl").textContent=k==="ot"?"عدد الساعات":"عدد الأيام";
  };
  const dflt=(today()>=range.start&&today()<=range.end)?today():range.end;
  openModal("مدخل رواتب جديد",`
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px">
    <label class="fld"><span>الموظف</span><select class="inp" id="hpEmp" onchange="_hrPiSwap()">${emps.map(e=>`<option value="${escapeAttr(e.id)}">${escapeHtml(e.name||"")}</option>`).join("")}</select></label>
    <label class="fld"><span>النوع</span><select class="inp" id="hpKind" onchange="_hrPiSwap()"><option value="var">قيمة بند متغيّر</option><option value="ot">وقت إضافي</option><option value="abs">غياب (أيام)</option></select></label>
    <label class="fld"><span>التاريخ</span><input class="inp" id="hpDate" type="date" value="${dflt}" min="${range.start}" max="${range.end}"></label>
    <label class="fld" id="hpVarBox"><span>البند</span><select class="inp" id="hpItem"></select></label>
    <label class="fld" id="hpVarAmtBox"><span>القيمة</span><input class="inp" id="hpAmt" type="number" step="0.01" min="0" value=""></label>
    <label class="fld" id="hpOtBox" style="display:none"><span>نوع الإضافي</span><select class="inp" id="hpOt"><option value="day">نهاري</option><option value="night">ليلي</option><option value="rest">راحة أسبوعية / عطلة</option></select></label>
    <label class="fld" id="hpQtyBox" style="display:none"><span id="hpQtyLbl">عدد</span><input class="inp" id="hpQty" type="number" step="0.25" min="0" value=""></label>
    <label class="fld" style="grid-column:1/-1"><span>ملاحظة</span><input class="inp" id="hpNote"></label>
  </div>`,()=>{
    if(!can("hrPayroll","add")){ toast("لا تملك صلاحية الإضافة",true); return false; }
    const k=document.querySelector("#hpKind").value, empId=document.querySelector("#hpEmp").value, date=document.querySelector("#hpDate").value;
    if(!date||date<range.start||date>range.end){ toast("التاريخ لازم يكون داخل الفترة ("+range.start+" → "+range.end+")",true); return false; }
    if(hrPayLockedByDate(date)){ toast("التشغيل لهذه الفترة معتمد — المدخلات مقفولة",true); return false; }
    const rec={id:"hpi"+Date.now(),page:"hrPayInput",kind:k,empId,date,status:"approved",note:document.querySelector("#hpNote").value.trim(),createdAt:new Date().toISOString(),createdBy:((typeof curU==="function"&&curU())||{}).no||null};
    if(k==="var"){
      const it=document.querySelector("#hpItem").value, amt=hrR2(document.querySelector("#hpAmt").value);
      if(!it){ toast("اختر البند",true); return false; } if(!(amt>=0)||document.querySelector("#hpAmt").value===""){ toast("القيمة مطلوبة",true); return false; }
      if((state.hrMoves||[]).some(m=>m&&m.page==="hrPayInput"&&m.kind==="var"&&m.empId===empId&&m.itemName===it&&String(m.date)>=range.start&&String(m.date)<=range.end)){ toast("البند ده له قيمة مدخلة بالفعل لهذا الموظف في الفترة — احذفها أولًا لو عايز تغيّرها",true); return false; }
      rec.itemName=it; rec.amount=amt;
    }else{
      const q=+document.querySelector("#hpQty").value; if(!(q>0)){ toast("الكمية لازم تكون أكبر من صفر",true); return false; }
      if(k==="ot"){ const e=hrEmp(empId); if(e&&e.stopOvertime){ toast("الوقت الإضافي موقوف لهذا الموظف",true); return false; } rec.otType=document.querySelector("#hpOt").value; }
      rec.qty=q;
    }
    state.hrMoves.push(rec); saveState(); igSyncPushBg("hrMoves",rec); toast("تم حفظ المدخل"); go("hrPayroll"); setTimeout(hrPayInputsOpen,40); return true;
  });
  window._hrPiSwap();
}
async function hrPayInputDel(id){
  if(!can("hrPayroll","delete")){ toast("لا تملك صلاحية الحذف",true); return; }
  const m=(state.hrMoves||[]).find(x=>x.id===id); if(!m) return;
  if(hrPayLockedByDate(m.date)){ toast("التشغيل معتمد — المدخلات مقفولة",true); return; }
  if(!await askConfirm("حذف المدخل؟",{ok:"حذف"})) return;
  try{
    if(m.serverId){
      const dr=await sb.from("hr_moves").delete().eq("id",m.serverId).select(); if(dr.error) throw new Error(dr.error.message);
      if(!(dr.data||[]).length){ const chk=await sb.from("hr_moves").select("id").eq("id",m.serverId).limit(1); if(chk.error) throw new Error(chk.error.message); if((chk.data||[]).length) throw new Error("السيرفر رفض الحذف (RLS)"); }
    }
  }catch(e){ toast("لم يتم الحذف — "+((e&&e.message)||e),true); return; }
  state.hrMoves=(state.hrMoves||[]).filter(x=>x.id!==id); hrPendDrop("hrMoves",id); saveState(); toast("تم الحذف");
  try{ closeModal(); }catch(_){ } go("hrPayroll"); setTimeout(hrPayInputsOpen,30);
}
/* ---- إعدادات الاحتساب + حسابات القيد ---- */
async function hrPayCfgOpen(){
  if(!(isAdmin()||can("hrPayroll","manage"))){ toast("لا تملك صلاحية إعدادات الرواتب",true); return; }
  if(typeof mdAccEnsure==="function"){ try{ await mdAccEnsure(); }catch(_){ } }
  const c=hrPayCfg(), accs=(typeof glState!=="undefined"?(glState.accounts||[]):[]).filter(a=>a&&(a.account_code||a.code)&&a.is_group!==true&&a.allow_posting!==false&&a.is_active!==false);
  const accSel=(id,cur)=>`<select class="inp" id="${id}"><option value="">— اختر —</option>${accs.map(a=>`<option value="${escapeAttr(String(a.id||""))}" ${String(a.id||"")===String(cur||"")?"selected":""}>${escapeHtml((a.account_code||a.code)+" — "+(a.account_name||a.name||""))}</option>`).join("")}</select>`;
  const n=(id,lbl,v,step)=>`<label class="fld"><span>${lbl}</span><input class="inp" id="${id}" type="number" step="${step||"any"}" value="${v}"></label>`;
  openModal("إعدادات احتساب الرواتب",`
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px">
    ${n("pcDays","أيام الشهر للأجر اليومي",c.daysBasis)}${n("pcHours","ساعات اليوم",c.hoursPerDay)}
    <label class="fld"><span>تناسب شهر التعيين/ترك الخدمة</span><select class="inp" id="pcProrate"><option value="1" ${c.prorate?"selected":""}>نعم</option><option value="0" ${c.prorate?"":"selected"}>لا (شهر كامل)</option></select></label>
    <label class="fld"><span>اسم بند أساس الإضافي</span><input class="inp" id="pcOtName" value="${escapeAttr(c.otBasisName)}"></label>
    ${n("pcOtDay","معامل الإضافي النهاري",c.otDay)}${n("pcOtNight","معامل الإضافي الليلي",c.otNight)}${n("pcOtRest","معامل الراحة/العطلة",c.otRest)}${n("pcAbs","معامل خصم الغياب",c.absMult)}
    <label class="fld"><span>احتساب التأمينات</span><select class="inp" id="pcInsOn"><option value="1" ${c.insOn?"selected":""}>نعم</option><option value="0" ${c.insOn?"":"selected"}>لا</option></select></label>
    ${n("pcInsEmp","حصة الموظف %",c.insEmpPct)}${n("pcInsCo","حصة الشركة %",c.insCoPct)}${n("pcInsMin","الحد الأدنى لأجر الاشتراك",c.insMin)}${n("pcInsMax","الحد الأقصى لأجر الاشتراك",c.insMax)}
    <label class="fld"><span>احتساب ضريبة كسب العمل</span><select class="inp" id="pcTaxOn"><option value="1" ${c.taxOn?"selected":""}>نعم</option><option value="0" ${c.taxOn?"":"selected"}>لا</option></select></label>
    ${n("pcTaxEx","الإعفاء الشخصي السنوي",c.taxExempt)}
    <label class="fld"><span>أساس سنة الإجازة</span><select class="inp" id="pcLeaveBasis"><option value="cal" ${c.leaveBasis==="ann"?"":"selected"}>سنة ميلادية (1/1 إلى 31/12)</option><option value="ann" ${c.leaveBasis==="ann"?"selected":""}>من تاريخ بداية إجازة الموظف أو تعيينه</option></select></label>
    <label class="fld"><span>ترحيل رصيد الإجازة للسنة الجديدة</span><select class="inp" id="pcLeaveCarry"><option value="0" ${c.leaveCarry===true?"":"selected"}>لا</option><option value="1" ${c.leaveCarry===true?"selected":""}>نعم</option></select></label>
    ${n("pcLeaveCap","الحد الأقصى للمرحّل (يوم)",(typeof c.leaveCarryCap==="number"&&c.leaveCarryCap>=0)?c.leaveCarryCap:21)}
    <label class="fld" style="grid-column:1/-1"><span>شرائح الضريبة السنوية — سطر لكل شريحة «حتى مبلغ : نسبة %» (آخر سطر بدون حد: 0 : النسبة)</span><textarea class="inp" id="pcBr" rows="7" dir="ltr">${escapeHtml(c.taxBr.map(b=>b[0]+" : "+b[1]).join("\n"))}</textarea></label>
  </div>
  <div class="chip warn" style="display:block;margin:10px 0">الأرقام الافتراضية (تأمينات 2026: 2,700–16,700 / حصة الموظف 11% / الإعفاء الشخصي 20,000 / الشرائح) مأخوذة من مصادر منشورة — راجعها مع المحاسب القانوني قبل أول تشغيل فعلي، وعدّلها هنا عند أي تغيير تشريعي.</div>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px">
    <label class="fld"><span>مدين: مصروف الرواتب</span>${accSel("pcAccExp",c.acc.expense)}</label>
    <label class="fld"><span>مدين: مصروف تأمينات (حصة الشركة)</span>${accSel("pcAccInsExp",c.acc.insExpense)}</label>
    <label class="fld"><span>دائن: التأمينات المستحقة</span>${accSel("pcAccInsPay",c.acc.insPayable)}</label>
    <label class="fld"><span>دائن: ضريبة كسب العمل المستحقة</span>${accSel("pcAccTax",c.acc.taxPayable)}</label>
    <label class="fld"><span>دائن: الرواتب المستحقة (الصافي)</span>${accSel("pcAccNet",c.acc.netPayable)}</label>
    <label class="fld"><span>دائن: جزاءات واستقطاعات أخرى</span>${accSel("pcAccOth",c.acc.otherDed)}</label>
    <label class="fld"><span>دائن: حساب السلف الافتراضي</span>${accSel("pcAccAdv",c.acc.advance)}</label>
  </div>`,()=>{
    const g=id=>document.querySelector("#"+id).value, f=id=>+g(id);
    const br=[]; const lines=g("pcBr").split(/\n/).map(s=>s.trim()).filter(Boolean);
    for(const ln of lines){ const m=/^(\d+(?:\.\d+)?)\s*[:：]\s*(\d+(?:\.\d+)?)$/.exec(ln); if(!m){ toast("شريحة غير صحيحة: "+ln,true); return false; } br.push([+m[1],+m[2]]); }
    if(!br.length||br[br.length-1][0]!==0){ toast("آخر شريحة لازم تكون بدون حد (0 : النسبة)",true); return false; }
    for(let i=1;i<br.length-1;i++) if(!(br[i][0]>br[i-1][0])){ toast("حدود الشرائح لازم تكون تصاعدية",true); return false; }
    if(br.length>1&&!(br[br.length-2][0]>0)){ toast("حدود الشرائح غير صحيحة",true); return false; }
    const num=["pcDays","pcHours","pcOtDay","pcOtNight","pcOtRest","pcAbs","pcInsEmp","pcInsCo","pcInsMin","pcInsMax","pcTaxEx"];
    if(num.some(id=>!(f(id)>=0))){ toast("القيم لازم تكون أرقامًا غير سالبة",true); return false; }
    if(!(f("pcDays")>0)||!(f("pcHours")>0)){ toast("أيام الشهر وساعات اليوم لازم تكون أكبر من صفر",true); return false; }
    if(f("pcInsMax")>0&&f("pcInsMax")<f("pcInsMin")){ toast("الحد الأقصى أقل من الأدنى",true); return false; }
    const cfg={daysBasis:f("pcDays"),hoursPerDay:f("pcHours"),prorate:g("pcProrate")==="1",otBasisName:g("pcOtName").trim()||"أساسي",otDay:f("pcOtDay"),otNight:f("pcOtNight"),otRest:f("pcOtRest"),absMult:f("pcAbs"),
      insOn:g("pcInsOn")==="1",insEmpPct:f("pcInsEmp"),insCoPct:f("pcInsCo"),insMin:f("pcInsMin"),insMax:f("pcInsMax"),taxOn:g("pcTaxOn")==="1",taxExempt:f("pcTaxEx"),taxBr:br,leaveBasis:g("pcLeaveBasis")==="ann"?"ann":"cal",leaveCarry:g("pcLeaveCarry")==="1",leaveCarryCap:Math.max(0,f("pcLeaveCap")||0),
      acc:{expense:g("pcAccExp"),insExpense:g("pcAccInsExp"),insPayable:g("pcAccInsPay"),taxPayable:g("pcAccTax"),netPayable:g("pcAccNet"),otherDed:g("pcAccOth"),advance:g("pcAccAdv")}};
    const _oc=((hrPayCfgRec()||{}).cfg)||{}; if(_oc.insVersions) cfg.insVersions=_oc.insVersions; if(_oc.taxVersions) cfg.taxVersions=_oc.taxVersions; if(_oc.reqLevels) cfg.reqLevels=_oc.reqLevels; if(_oc.cashTreas) cfg.cashTreas=_oc.cashTreas;
    let rec=hrPayCfgRec(); if(!rec){ rec={id:"paycfg1",no:"",name:"إعدادات الرواتب"}; state.hrPayCfg.push(rec); }
    rec.cfg=Object.assign({},_oc,cfg); hrHist(rec,"cfg");
    saveState(); hrCatPushBg("hrPayCfg",rec);
    try{ audit("hr_payroll_cfg","تعديل إعدادات احتساب الرواتب"); }catch(_){ }
    toast("تم حفظ الإعدادات — أي مسودة قديمة محتاجة إعادة حفظ"); go("hrPayroll"); return true;
  });
}
/* ---- ترحيل القيد المحاسبي ---- */
function hrPayEntryPlan(run,ctx){
  if(Array.isArray(hrPayCfg().entry)&&hrPayCfg().entry.length) return hrPayEntryPlan2(run,ctx);
  const cfg=hrPayCfg(), a=cfg.acc, T=run.totals, c=x=>igCents(x), lines=[], miss=[];
  const add=(acc,dr,cr,desc,label)=>{ if(!dr&&!cr) return; if(!acc) miss.push(label); lines.push({acc,dr,cr,desc}); };
  const D=" — رواتب "+(run.periodName||run.month);
  /* مركز التكلفة: مصروف الرواتب وحصة التأمينات بتتقسم على مركز تكلفة الموظف (المحفوظ في الكشف)، والباقي بدون مركز. المجموع ثابت. */
  const split=(acc,total,pick,desc,label)=>{ const by={}; run.rows.forEach(r=>{ const k=r.cc||""; if(!k) return; by[k]=(by[k]||0)+c(pick(r)); }); let used=0; Object.keys(by).forEach(k=>{ if(by[k]>0){ used+=by[k]; if(!acc) miss.push(label); lines.push({acc,dr:by[k],cr:0,desc:desc+" (مركز تكلفة)",cc:k}); } }); add(acc,total-used,0,desc,label); };
  split(a.expense,c(hrR2(T.gross-T.absDed)),r=>hrR2(r.gross-r.absDed),"مصروف الرواتب"+D,"حساب مصروف الرواتب");
  split(a.insExpense,c(T.insCo),r=>r.insCo,"حصة الشركة في التأمينات"+D,"حساب مصروف تأمينات الشركة");
  add(a.insPayable,0,c(hrR2(T.insEmp+T.insCo)),"التأمينات المستحقة"+D,"حساب التأمينات المستحقة");
  add(a.taxPayable,0,c(T.tax),"ضريبة كسب العمل"+D,"حساب ضريبة كسب العمل");
  const byAcc={};
  run.rows.forEach(r=>(r.insts||[]).forEach(x=>{ const ad=(state.hrAdvances||[]).find(y=>y.id===x.advId); const t=ad&&ad.advTypeId?(state.hrAdvTypes||[]).find(z=>z.id===ad.advTypeId):null; const acc=(t&&t.accountId)||(ad&&ad.accountId)||a.advance||""; byAcc[acc]=(byAcc[acc]||0)+c(x.amount); }));
  Object.keys(byAcc).forEach(acc=>add(acc,0,byAcc[acc],"أقساط سلف الموظفين"+D,"حساب السلف"));
  add(a.otherDed,0,c(hrR2(T.pens+T.fixDed+T.varDed)),"جزاءات واستقطاعات أخرى"+D,"حساب الجزاءات والاستقطاعات الأخرى");
  add(a.netPayable,0,c(T.net),"صافي الرواتب المستحقة"+D,"حساب الرواتب المستحقة");
  const td=lines.reduce((t,l)=>t+l.dr,0), tc=lines.reduce((t,l)=>t+l.cr,0);
  return {lines,td,tc,miss:Array.from(new Set(miss)),warns:[]};
}
/* ==== r12: إعداد قيد الرواتب (سطور: حساب + بند + مدين/دائن + مركز تكلفة) ==== */
const HR_PE_BASES=[
  ["gross","إجمالي الاستحقاقات"],["ot","الوقت الإضافي"],["rewards","المكافآت"],["abs","خصم الغياب"],
  ["insEmp","التأمينات: حصة الموظف"],["insCo","التأمينات: حصة الشركة"],["ins","التأمينات: الحصتين"],
  ["tax","ضريبة كسب العمل"],["adv","أقساط السلف"],["pens","الجزاءات"],["dedItems","بنود الاستقطاع (كلها)"],["otherDed","الجزاءات وبنود الاستقطاع"],["net","صافي الرواتب"]];
function hrPeItemNames(){
  const E=new Set(), D=new Set();
  (state.hrEmployees||[]).forEach(e=>(e&&e.salaryItems||[]).forEach(i=>{ if(!i||!i.name) return; (i.kind==="ded"?D:E).add(i.name); }));
  ((hrPayCfg().entry)||[]).forEach(l=>{ const m=/^([ed]):(.*)$/.exec(l.base||""); if(m) (m[1]==="d"?D:E).add(m[2]); });
  return {E:Array.from(E).sort(),D:Array.from(D).sort()};
}
function hrPeBaseLabel(b){
  const m=/^([ed]):(.*)$/.exec(b||""); if(m) return (m[1]==="d"?"بند استقطاع: ":"بند: ")+m[2];
  const x=HR_PE_BASES.find(v=>v[0]===b); return x?x[1]:(b||"");
}
function hrPeVal(r,b){
  const m=/^([ed]):(.*)$/.exec(b||""); if(m){ const mp=m[1]==="d"?r.itD:r.itE; return mp?(+mp[m[2]]||0):NaN; }
  switch(b){
    case "gross": return +r.gross||0; case "ot": return +r.ot||0; case "rewards": return +r.rewards||0; case "abs": return +r.absDed||0;
    case "insEmp": return +r.insEmp||0; case "insCo": return +r.insCo||0; case "ins": return hrR2((+r.insEmp||0)+(+r.insCo||0));
    case "tax": return +r.tax||0; case "adv": return +r.adv||0; case "pens": return +r.pens||0;
    case "dedItems": return hrR2((+r.fixDed||0)+(+r.varDed||0)); case "otherDed": return hrR2((+r.pens||0)+(+r.fixDed||0)+(+r.varDed||0));
    case "net": return +r.net||0;
  }
  return 0;
}
function hrPeDefault(){
  const accs=(typeof glState!=="undefined"?(glState.accounts||[]):[]);
  const id=code=>{ const a=accs.find(x=>String(x.account_code||x.code||"")===code); return a?String(a.id):""; };
  const exp=id("430101010001");
  /* r13: كل بند استحقاق على حسابه: المواصلات/الانتقال ← مصروف بدل انتقال، الوقود/البنزين ← مصروف بدل بنزين، والباقي ← مصروف الأجور */
  const trn=id("430101010002")||exp, fuel=id("430101010003")||exp;
  const items=hrPeItemNames().E;
  const earn=items.length?items.map(n=>({acc:/مواصل|انتقال/.test(n)?trn:(/وقود|بنزين/.test(n)?fuel:exp),base:"e:"+n,side:"dr",cc:"org"}))
    .concat([{acc:exp,base:"ot",side:"dr",cc:"org"},{acc:exp,base:"rewards",side:"dr",cc:"org"}]):[{acc:exp,base:"gross",side:"dr",cc:"org"}];
  return earn.concat([{acc:exp,base:"abs",side:"cr",cc:"org"},{acc:"",base:"insCo",side:"dr",cc:"org"},{acc:"",base:"ins",side:"cr",cc:""},
    {acc:"",base:"tax",side:"cr",cc:""},{acc:id("410205030001")||"@adv",base:"adv",side:"cr",cc:""},{acc:"",base:"otherDed",side:"cr",cc:""},{acc:id("420304010001"),base:"net",side:"cr",cc:""}]);
}
/* مركز التكلفة من الهيكل الإداري: الموظف ← وحدته ← المركز المربوط بيها في شاشة الهيكل الإداري. لو مفيش: بدون مركز */
async function hrPeCtx(){
  const ctx={orgCC:{},ccName:{}};
  try{
    const [o,c]=await Promise.all([sb.from("fa_org_units").select("*"),sb.from("gl_cost_centers").select("id,center_code,center_name,is_group,is_active")]);
    /* r15: المركز المربوط بالإدارة في شاشة الهيكل الإداري بس (آخر مستوى). الإدارة اللي ملهاش مركز: السطر بيترحّل من غير مركز (null) */
    const leaf={}; (c.data||[]).forEach(x=>{ ctx.ccName[x.id]=x.center_code+" — "+x.center_name; if(x.is_active!==false&&!x.is_group) leaf[x.id]=1; });
    (o.data||[]).forEach(u=>{ if(u.cost_center_id&&leaf[u.cost_center_id]) ctx.orgCC[u.id]=u.cost_center_id; });
    ctx.ccList=(c.data||[]).filter(x=>x.is_active!==false&&!x.is_group).sort((a,b)=>String(a.center_code).localeCompare(String(b.center_code)));
    ctx.ok=!o.error&&!c.error;
  }catch(_){ ctx.ok=false; }
  return ctx;
}
function hrPayEntryPlan2(run,ctx){
  const cfg=hrPayCfg(), L=cfg.entry, a=cfg.acc, c=x=>igCents(x), lines=[], miss=[], warns=[];
  ctx=ctx||{orgCC:{},ccName:{}};
  const D=" — رواتب "+(run.periodName||run.month), rows=run.rows||[];
  const empOrg=r=>{ if(r.orgId) return r.orgId; const e=(state.hrEmployees||[]).find(x=>x.id===r.empId); return (e&&e.orgId)||""; };
  const ccOf=(r,mode)=>mode==="org"?(ctx.orgCC[empOrg(r)]||""):(mode||"");
  if(L.some(l=>/^[ed]:/.test(l.base||""))&&rows.some(r=>!r.itE)) miss.push("التشغيل ده اتحفظ قبل إعداد القيد ومفيهوش قيمة كل بند — احسبه واحفظه تاني قبل الاعتماد");
  L.forEach((l,ix)=>{
    const lab="سطر "+(ix+1)+" ("+hrPeBaseLabel(l.base)+")", desc=hrPeBaseLabel(l.base)+D, g={};
    if(l.base==="adv"&&l.acc==="@adv"){
      rows.forEach(r=>(r.insts||[]).forEach(x=>{ const ad=(state.hrAdvances||[]).find(y=>y.id===x.advId); const t=ad&&ad.advTypeId?(state.hrAdvTypes||[]).find(z=>z.id===ad.advTypeId):null; const acc=(t&&t.accountId)||(ad&&ad.accountId)||a.advance||""; const k=acc+"|"+ccOf(r,l.cc); g[k]=(g[k]||0)+c(x.amount); }));
    }else rows.forEach(r=>{ const v=hrPeVal(r,l.base); if(!isFinite(v)) return; const k=(l.acc||"")+"|"+ccOf(r,l.cc); g[k]=(g[k]||0)+c(v); });
    Object.keys(g).forEach(k=>{ const amt=g[k]; if(!amt) return; const [acc,cc]=k.split("|"); if(!acc) miss.push(lab+": اختار الحساب");
      const dr=(l.side==="dr")===(amt>0); lines.push({acc,dr:dr?Math.abs(amt):0,cr:dr?0:Math.abs(amt),desc,cc:cc||"",base:l.base}); });
  });
  /* بنود ليها قيمة ومش داخلة في أي سطر */
  const has=b=>L.some(l=>l.base===b), cov={};
  const N=hrPeItemNames(), tot=b=>rows.reduce((t,r)=>{ const v=hrPeVal(r,b); return t+(isFinite(v)?c(v):0); },0);
  N.E.forEach(n=>{ cov["e:"+n]=has("e:"+n)||has("gross"); });
  N.D.forEach(n=>{ cov["d:"+n]=has("d:"+n)||has("dedItems")||has("otherDed"); });
  cov.ot=has("ot")||has("gross"); cov.rewards=has("rewards")||has("gross"); cov.abs=has("abs");
  cov.insEmp=has("insEmp")||has("ins"); cov.insCo=has("insCo")||has("ins"); cov.tax=has("tax"); cov.adv=has("adv"); cov.pens=has("pens")||has("otherDed"); cov.net=has("net");
  Object.keys(cov).forEach(b=>{ if(!cov[b]&&tot(b)) warns.push("«"+hrPeBaseLabel(b)+"» ليه قيمة ("+fmt(tot(b)/100)+") ومش داخل في أي سطر"); });
  const td=lines.reduce((t,l)=>t+l.dr,0), tc=lines.reduce((t,l)=>t+l.cr,0);
  return {lines,td,tc,miss:Array.from(new Set(miss)),warns};
}
async function hrPayEntryOpen(){
  if(!(isAdmin()||can("hrPayroll","manage"))){ toast("لا تملك صلاحية إعدادات الرواتب",true); return; }
  if(typeof mdAccEnsure==="function"){ try{ await mdAccEnsure(); }catch(_){ } }
  const ctx=await hrPeCtx(); window.__hrPeCtx=ctx;
  const cur=hrPayCfg().entry;
  window.__hrPe=(Array.isArray(cur)&&cur.length?cur:hrPeDefault()).map(x=>Object.assign({},x));
  openModal("إعداد قيد الرواتب",`
  <div style="font-size:12.5px;color:var(--muted);margin-bottom:8px">كل سطر = حساب + البند اللي قيمته بتتحط فيه + مدين أو دائن + مركز التكلفة. «حسب الهيكل الإداري» معناه إن كل موظف بيترمي على مركز التكلفة بتاع وحدته، واللي وحدته ملهاش مركز بيترمي من غير مركز. التقسيم بيحصل وقت الترحيل بس، وبتشوف معاينة القيد قبل التأكيد.</div>
  <div class="card hr-pe-wrap" style="overflow:auto;padding:0"><table class="hr-pe-t" style="font-size:12.5px;min-width:760px;width:100%"><thead><tr><th style="width:34px">#</th><th>الحساب</th><th>البند</th><th style="width:92px">مدين / دائن</th><th>مركز التكلفة</th><th style="width:40px"></th></tr></thead><tbody id="hrPeBody"></tbody></table></div>
  <div style="display:flex;gap:8px;flex-wrap:nowrap;margin-top:8px"><button type="button" class="btn ghost" style="flex:0 1 auto;width:auto;min-width:0" onclick="hrPeAdd()">+ سطر</button><button type="button" class="btn ghost" style="flex:0 1 auto;width:auto;min-width:0" onclick="hrPeReset()">القالب المقترح</button></div>
  <div class="chip" style="display:block;margin-top:8px;white-space:normal;line-height:1.6">لازم القيد يطلع متوازن وقت الترحيل. لو بند ليه قيمة ومش داخل في أي سطر هيظهرلك تنبيه في المعاينة. لو مسحت كل السطور، الترحيل بيرجع يستخدم حسابات «إعدادات الاحتساب».</div>`,()=>hrPeSave());
  hrPeWide("حفظ الإعداد"); hrPeDraw();
}
function hrPeWide(okTxt){ try{ const m=document.querySelector("#modalBackdrop .modal"); if(!m) return; m.classList.add("modal-wide"); if(innerWidth>900){ m.style.setProperty("max-width","96vw","important"); m.style.setProperty("width","min(1080px,96vw)","important"); } const ok=m.querySelector('.mfoot .btn[onclick="confirmModal()"]'); if(ok&&okTxt) ok.textContent=okTxt; }catch(_){ } }
function hrPeDraw(){
  const body=document.querySelector("#hrPeBody"); if(!body) return;
  const ctx=window.__hrPeCtx||{ccList:[]}, N=hrPeItemNames();
  const accs=(typeof glState!=="undefined"?(glState.accounts||[]):[]).filter(a=>a&&(a.account_code||a.code)&&a.is_group!==true&&a.allow_posting!==false&&a.is_active!==false).sort((x,y)=>String(x.account_code||x.code).localeCompare(String(y.account_code||y.code)));
  const opt=(v,l,cur)=>`<option value="${escapeAttr(String(v))}" ${String(v)===String(cur||"")?"selected":""}>${escapeHtml(l)}</option>`;
  body.innerHTML=window.__hrPe.map((r,i)=>{
    const accO=opt("","— اختر الحساب —",r.acc)+(r.base==="adv"?opt("@adv","حساب السلفة (حسب نوعها)",r.acc):"")+accs.map(a=>opt(a.id,(a.account_code||a.code)+" — "+(a.account_name||a.name||""),r.acc)).join("");
    const baseO=`<optgroup label="الإجماليات">${HR_PE_BASES.map(b=>opt(b[0],b[1],r.base)).join("")}</optgroup>`+(N.E.length?`<optgroup label="بنود الاستحقاق">${N.E.map(n=>opt("e:"+n,n,r.base)).join("")}</optgroup>`:"")+(N.D.length?`<optgroup label="بنود الاستقطاع">${N.D.map(n=>opt("d:"+n,n,r.base)).join("")}</optgroup>`:"");
    const ccO=opt("","بدون مركز تكلفة",r.cc)+opt("org","حسب الهيكل الإداري",r.cc)+((ctx.ccList||[]).length?`<optgroup label="مركز ثابت">${ctx.ccList.map(x=>opt(x.id,x.center_code+" — "+x.center_name,r.cc)).join("")}</optgroup>`:"");
    return `<tr><td>${i+1}</td><td><select class="inp" style="min-width:220px" onchange="hrPeSet(${i},'acc',this.value)">${accO}</select></td><td><select class="inp" style="min-width:170px" onchange="hrPeSet(${i},'base',this.value)">${baseO}</select></td><td><select class="inp" onchange="hrPeSet(${i},'side',this.value)">${opt("dr","مدين",r.side)}${opt("cr","دائن",r.side)}</select></td><td><select class="inp" style="min-width:170px" onchange="hrPeSet(${i},'cc',this.value)">${ccO}</select></td><td><button type="button" class="btn ghost sm" title="حذف السطر" onclick="hrPeDel(${i})">✕</button></td></tr>`;
  }).join("")||'<tr><td colspan="6" style="text-align:center;color:var(--muted)">مفيش سطور. الترحيل هيستخدم حسابات «إعدادات الاحتساب».</td></tr>';
}
function hrPeSet(i,k,v){ const r=window.__hrPe[i]; if(!r) return; r[k]=v; if(k==="base"&&v!=="adv"&&r.acc==="@adv") r.acc=""; if(k==="base") hrPeDraw(); }
function hrPeAdd(){ window.__hrPe.push({acc:"",base:"gross",side:"dr",cc:""}); hrPeDraw(); }
function hrPeDel(i){ window.__hrPe.splice(i,1); hrPeDraw(); }
function hrPeReset(){ window.__hrPe=hrPeDefault(); hrPeDraw(); }
function hrPeSave(){
  const L=(window.__hrPe||[]).map(r=>({acc:String(r.acc||""),base:String(r.base||""),side:r.side==="cr"?"cr":"dr",cc:String(r.cc||"")}));
  if(L.some(r=>!r.base)){ toast("كل سطر لازم يكون له بند",true); return false; }
  let rec=hrPayCfgRec(); if(!rec){ rec={id:"paycfg1",no:"",name:"إعدادات الرواتب"}; state.hrPayCfg.push(rec); }
  rec.cfg=Object.assign({},rec.cfg||{},{entry:L}); hrHist(rec,"cfg");
  saveState(); hrCatPushBg("hrPayCfg",rec);
  try{ audit("hr_payroll_cfg","تعديل إعداد قيد الرواتب ("+L.length+" سطر)"); }catch(_){ }
  toast(L.length?"تم حفظ إعداد القيد ("+L.length+" سطر)":"اتمسح إعداد القيد — الترحيل هيستخدم حسابات «إعدادات الاحتساب»"); return true;
}
async function hrPayPostOpen(){
  if(!can("hrPayroll","post")){ toast("لا تملك صلاحية الترحيل",true); return; }
  const per=hrPaySelPeriod(), run=hrPayRunFor(per,hrPayMonth);
  if(!run||run.status!=="approved"){ toast("لازم التشغيل يكون معتمد قبل الترحيل",true); return; }
  if(typeof mdAccEnsure==="function"){ try{ await mdAccEnsure(); }catch(_){ } }
  const _pe=Array.isArray(hrPayCfg().entry)&&hrPayCfg().entry.length, pctx=await hrPeCtx();
  const plan=hrPayEntryPlan(run,pctx);
  if(plan.miss.length){ toast((_pe?"راجع «إعداد قيد الرواتب»: ":"اربط الحسابات الناقصة من «إعدادات الاحتساب»: ")+plan.miss.join("، "),true); return; }
  if(plan.td!==plan.tc||!plan.td){ toast("القيد غير متوازن ("+plan.td/100+" / "+plan.tc/100+") — راجع الكشف",true); return; }
  let years=[],periods=[],journals=[];
  try{ const [yr,pr,jr]=await Promise.all([sb.from("gl_fiscal_years").select("*"),sb.from("gl_periods").select("*"),sb.from("gl_journals").select("*")]); years=yr.data||[]; periods=pr.data||[]; journals=(jr.data||[]).filter(j=>j.is_active!==false); }
  catch(e){ toast("تعذر تحميل بيانات الترحيل",true); return; }
  const date=run.rangeEnd, y=years.find(v=>v.start_date<=date&&v.end_date>=date);
  if(!y){ toast("لا توجد سنة مالية تغطي "+date,true); return; }
  const gp=periods.find(v=>v.fiscal_year_id===y.id&&v.start_date<=date&&v.end_date>=date&&v.status!=="closed");
  if(!gp){ toast("لا توجد فترة محاسبية مفتوحة تغطي "+date,true); return; }
  if(!journals.length){ toast("لا توجد يوميات متاحة",true); return; }
  const accName=id=>{ const a=(typeof glState!=="undefined"?(glState.accounts||[]):[]).find(x=>String(x.id)===String(id)); return a?((a.account_code||a.code)+" — "+(a.account_name||a.name||"")):String(id); };
  window._hrPayPostCtx={runId:run.id,y,gp,journals,plan,date,pctx};
  const ccN=id=>id?(pctx.ccName[id]||id):"";
  openModal("ترحيل رواتب "+(run.periodName||run.month),`
  <label class="fld"><span>اليومية</span><select class="inp" id="hppJournal">${journals.map(j=>`<option value="${escapeAttr(String(j.journal_code))}">${escapeHtml(String(j.journal_code)+" — "+(j.journal_name||""))}</option>`).join("")}</select></label>
  <div class="card" style="margin-top:8px;overflow:auto;padding:0"><table style="font-size:12px;min-width:780px;width:100%;white-space:nowrap"><thead><tr><th>الحساب</th><th>البيان</th><th>مركز التكلفة</th><th>مدين</th><th>دائن</th></tr></thead><tbody>
  ${plan.lines.map(l=>`<tr><td>${escapeHtml(accName(l.acc))}</td><td>${escapeHtml(l.desc)}</td><td>${escapeHtml(ccN(l.cc))}</td><td>${l.dr?fmt(l.dr/100):""}</td><td>${l.cr?fmt(l.cr/100):""}</td></tr>`).join("")}
  </tbody><tfoot><tr><td colspan="3"><strong>الإجمالي</strong></td><td><strong>${fmt(plan.td/100)}</strong></td><td><strong>${fmt(plan.tc/100)}</strong></td></tr></tfoot></table></div>
  ${(plan.warns||[]).length?`<div class="chip warn" style="display:block;margin-top:8px;white-space:normal;line-height:1.6">${plan.warns.map(escapeHtml).join("<br>")}</div>`:""}
  <div class="chip warn" style="display:block;margin-top:8px">تاريخ القيد: ${escapeHtml(hrDmy(date))}. بعد الترحيل التشغيل يتحوّل «مرحّل» ولا يمكن إلغاء اعتماده من هنا.</div>`,()=>{ hrPayPostDo(); return false; });
  hrPeWide("تأكيد الترحيل");
}
async function hrPayPostDo(){
  const X=window._hrPayPostCtx; if(!X||hrPayBusy) return;
  const run=(state.hrPayrollRuns||[]).find(r=>r.id===X.runId); if(!run||run.status!=="approved") return;
  if(!can("hrPayroll","post")){ toast("لا تملك صلاحية الترحيل",true); return; }
  const j=X.journals.find(x=>String(x.journal_code)===String(document.querySelector("#hppJournal").value)); if(!j){ toast("اختر اليومية",true); return; }
  const plan=hrPayEntryPlan(run,X.pctx); if(plan.miss.length||plan.td!==plan.tc||!plan.td){ toast("القيد غير جاهز — راجع الحسابات",true); return; }
  hrPayBusy=true; let entry=null;
  try{
    const ref="payroll:"+run.id;
    const ex=await sb.from("gl_posting_sources").select("entry_id").eq("source_system","الرواتب").eq("source_ref",ref).limit(1);
    if(ex.error) throw ex.error;
    if((ex.data||[]).length) throw new Error("التشغيل ده اتعمله قيد قبل كده (مرجع "+ref+") — راجع القيود قبل أي محاولة تانية");
    const date=X.date, prefix=String(parseInt(date.slice(5,7),10));
    const ne=await sb.from("gl_entries").select("entry_no").like("entry_no",prefix+"%"); if(ne.error) throw ne.error;
    const seqs=(ne.data||[]).map(r=>String(r.entry_no||"")).filter(n=>/^\d+$/.test(n)&&n.length===prefix.length+4).map(n=>parseInt(n.slice(prefix.length),10));
    const entryNo=prefix+String((seqs.length?Math.max(...seqs):0)+1).padStart(4,"0");
    entry=await glInsert("gl_entries",{entry_no:entryNo,journal_id:j.id,fiscal_year_id:X.y.id,period_id:X.gp.id,entry_date:date,document_date:date,description:"قيد رواتب "+(run.periodName||run.month)+" — [مستند: "+ref+"]",status:"draft",currency_code:"EGP",exchange_rate:1,total_debit:plan.td/100,total_credit:plan.tc/100});
    const lr=await sb.from("gl_entry_lines").insert(plan.lines.map((x,i)=>({entry_id:entry.id,line_no:i+1,account_id:x.acc,description:x.desc,debit:x.dr/100,credit:x.cr/100,...(x.cc?{cost_center_id:x.cc}:{})}))); if(lr.error) throw lr.error;
    const pr=await sb.rpc("gl_post_entry_authorized",{p_entry_id:entry.id}); if(pr.error) throw pr.error;
    try{ await sb.from("gl_posting_sources").insert({entry_id:entry.id,source_system:"الرواتب",source_ref:ref}); }catch(_){ }
    run.status="posted"; run.entryId=entry.id; run.entryNo=entryNo; run.postedAt=new Date().toISOString(); run.postedBy=((typeof curU==="function"&&curU())||{}).no||null; run.postedJournal=String(j.journal_code);
    hrHist(run,"post",{entryNo,net:run.totals.net});
    saveState(); igSyncPushBg("hrPayrollRuns",run);
    try{ audit("hr_payroll_post","ترحيل رواتب "+(run.periodName||run.month)+" بقيد "+entryNo+" — صافي "+fmt(run.totals.net)); }catch(_){ }
    toast("✓ تم ترحيل الرواتب بقيد رقم "+entryNo); closeModal(); go("hrPayroll");
  }catch(e){
    /* لو القيد اتعمل مسودة ومترحّلش: نشيله عشان ما يفضلش قيد يتيم */
    if(entry&&entry.id){ try{ const pc=await sb.from("gl_entries").select("status").eq("id",entry.id).limit(1); const st=pc.data&&pc.data[0]&&pc.data[0].status; if(st==="draft"){ await sb.from("gl_entry_lines").delete().eq("entry_id",entry.id); await sb.from("gl_entries").delete().eq("id",entry.id); } }catch(_){ } }
    toast("ما اترحّلتش: "+((e&&e.message)||e),true);
  }finally{ hrPayBusy=false; }
}
/* ---- سجل المراجعة ---- */
function hrPayAuditOpen(){
  const per=hrPaySelPeriod(), run=hrPayRunFor(per,hrPayMonth);
  const AL={save:"حفظ مسودة",approve:"اعتماد",revoke:"إلغاء اعتماد",post:"ترحيل قيد",close:"إقفال فترة",reopen:"فتح فترة بعد الإقفال",cfg:"تعديل إعدادات"};
  const ev=[].concat((run&&run.history||[]).map(h=>Object.assign({src:"التشغيل"},h)),(per&&per.history||[]).map(h=>Object.assign({src:"الفترة"},h))).sort((a,b)=>String(a.at).localeCompare(String(b.at)));
  openModal("سجل المراجعة — "+(per?(per.no+" / "+per.year):hrPayMonth),`
  <div class="card" style="overflow:auto"><table style="font-size:12px"><thead><tr><th>الوقت</th><th>المصدر</th><th>الإجراء</th><th>المستخدم</th><th>التفاصيل</th></tr></thead><tbody>
  ${ev.map(h=>`<tr><td dir="ltr">${escapeHtml(String(h.at||"").slice(0,16).replace("T"," "))}</td><td>${h.src}</td><td>${AL[h.action]||escapeHtml(h.action||"")}</td><td>${escapeHtml(h.byName||String(h.by||""))}</td><td>${[h.reason?("السبب: "+escapeHtml(h.reason)):"",h.net!=null?("صافي "+fmt(h.net)):"",h.count!=null?(h.count+" موظف"):"",h.entryNo?("قيد "+escapeHtml(String(h.entryNo))):""].filter(Boolean).join(" — ")}</td></tr>`).join("")||'<tr><td colspan="5">لا توجد أحداث مسجّلة</td></tr>'}
  </tbody></table></div>
  <div style="font-size:12px;color:var(--muted);margin-top:6px">السجل ده محفوظ مع السجل نفسه. السجل غير القابل للتعديل (بتوقيت السيرفر واسم المستخدم الحقيقي) بيتكتب على السيرفر تلقائيًا بعد تشغيل ملف ERP-HR-PAYROLL-0089.sql.</div>`,()=>true);
  const okb=document.querySelector("#modalBackdrop .mfoot .btn:not(.ghost)"); if(okb) okb.style.setProperty("display","none","important");
  const cb=document.querySelector("#modalBackdrop .mfoot .btn.ghost"); if(cb) cb.textContent="إغلاق";
}
/* ---- إقفال/فتح الفترة: الإقفال بعد اعتماد، والفتح بسبب موثّق ---- */
async function hrPayPeriodToggle(id){
  if(!can("hrPayPeriods","close")){ toast("لا تملك صلاحية الإقفال/الفتح",true); return; }
  const p=(state.hrPayPeriods||[]).find(x=>x.id===id); if(!p) return;
  const run=(state.hrPayrollRuns||[]).find(r=>r.periodId===p.id);
  if(p.status!=="closed"){
    const hasEmp=hrPayEmpsFor({start:p.startDate||"",end:p.endDate||""}).length>0;
    if(hasEmp&&!(run&&(run.status==="approved"||run.status==="posted"))){ toast("لا يمكن إقفال الفترة قبل اعتماد تشغيل الرواتب لها",true); return; }
    p.status="closed"; hrHist(p,"close");
    try{ audit("hr_period_close","إقفال فترة رواتب "+p.no+" / "+p.year); }catch(_){ }
  }else{
    if(run&&run.status==="posted"){ toast("رواتب الفترة مرحّلة بقيد رقم "+(run.entryNo||"")+" — لا يمكن فتحها قبل معالجة القيد محاسبيًا",true); return; }
    const reason=await askPrompt("سبب فتح الفترة بعد الإقفال (مطلوب ويُسجَّل في سجل المراجعة)","");
    if(!reason||!String(reason).trim()){ toast("السبب مطلوب لفتح فترة مقفولة",true); return; }
    const rs=String(reason).trim();
    if(run&&run.status==="approved") hrPayRevokeRun(run,"فتح الفترة: "+rs);
    else if(run&&run.status==="legacy"){ run.status="draft"; hrHist(run,"revoke",{reason:"فتح الفترة: "+rs}); igSyncPushBg("hrPayrollRuns",run); }
    p.status="open"; hrHist(p,"reopen",{reason:rs});
    try{ audit("hr_period_reopen","فتح فترة رواتب "+p.no+" / "+p.year+" — السبب: "+rs); }catch(_){ }
  }
  saveState(); igSyncPushBg("hrPayPeriods",p);
  toast(p.status==="closed"?"تم إقفال الفترة":"تم فتح الفترة — التشغيل رجع مسودة"); go("hrPayPeriods");
}
function hrPayPeriodAudit(id){
  const p=(state.hrPayPeriods||[]).find(x=>x.id===id); if(!p) return;
  const AL={close:"إقفال",reopen:"فتح بعد الإقفال"};
  openModal("سجل الفترة "+p.no+" / "+p.year,`<div class="card" style="overflow:auto"><table style="font-size:12px"><thead><tr><th>الوقت</th><th>الإجراء</th><th>المستخدم</th><th>السبب</th></tr></thead><tbody>${(p.history||[]).map(h=>`<tr><td dir="ltr">${escapeHtml(String(h.at||"").slice(0,16).replace("T"," "))}</td><td>${AL[h.action]||escapeHtml(h.action||"")}</td><td>${escapeHtml(h.byName||String(h.by||""))}</td><td>${escapeHtml(h.reason||"")}</td></tr>`).join("")||'<tr><td colspan="4">لا توجد أحداث</td></tr>'}</tbody></table></div>`,()=>true);
  const okb=document.querySelector("#modalBackdrop .mfoot .btn:not(.ghost)"); if(okb) okb.style.setProperty("display","none","important");
  const cb=document.querySelector("#modalBackdrop .mfoot .btn.ghost"); if(cb) cb.textContent="إغلاق";
}
/* ---- جدولة أقساط السلف ---- */

function hrAdvSchedBtn(a){
  /* زرار «أقساط» متاح لكل السلف ما عدا المرفوضة أو المحذوفة. القديمة اللي من غير status بتبقى متاحة. */
  if(a.status==="rejected"||a.status==="deleted") return "";
  return ` <button type="button" class="btn ghost sm" onclick="hrAdvSchedForm('${escapeAttr(a.id)}')" title="تقسيم السلفة لأقساط شهرية">📅 أقساط</button>`;
}

/* ترحيل السلفة في النظامين مرة واحدة (قيد المحاسبة + حركة العهدة/الخزنة) */
window.hrAdvPostBoth=async function(id){
  const a=(state.hrAdvances||[]).find(x=>x.id===id); if(!a) return;
  if(!can("hrAdvances","post")){ toast("لا تملك صلاحية الترحيل",true); return; }
  if(a.postedEntryNo){ toast("السلفة مُرحّلة بالفعل بقيد "+a.postedEntryNo,true); return; }
  if(a.custodyEntryId){
    /* gz75: قيد واحد للسلفة وحركة العهدة — الترحيل من هنا بيرحّل نفس الحركة بدالة البرنامج */
    try{ if(typeof igAdvSyncFromCustody==="function") igAdvSyncFromCustody(); }catch(_){ }
    const _ce=(typeof custodyCache!=="undefined"&&custodyCache&&custodyCache.entries||[]).find(x=>x&&String(x.id)===String(a.custodyEntryId));
    if(_ce&&_ce.gl_entry_id&&_ce.gl_entry_no){ toast("السلفة مُرحّلة بالفعل بقيد "+String(_ce.gl_entry_no),true); return; }
    if(typeof igAdvPostCustodyLoan==="function"){ igAdvPostCustodyLoan(id); return; }
    toast("حركة العهدة مش محمّلة — افتح شاشة العهود مرة وأعد المحاولة",true); return;
  }
  if(!await askConfirm("ترحيل السلفة "+hrAdvNoFull(a)+" للموظف "+hrEmpName(a.empId)+" بمبلغ "+fmt(a.amount)+"؟\n\nهيتم إنشاء حركة الصرف من "+(a.source==="custody"?"العهدة":a.source==="bank"?"البنك":"الخزنة")+" وقيد المحاسبة معًا في عملية واحدة.",{title:"ترحيل في النظامين",ok:"نعم، رحّل الاتنين",cancel:"إلغاء"})) return;
  /* hrAdvAutoDisburse بيعمل الحركة في النظام الأول (custody_entries أو ig_hr_disburse_advance RPC)
     و{post:true} بيفتح شاشة ترحيل القيد تلقائي لحركة العهدة. لسلف الخزنة الـRPC بيرحّل القيد تلقائي. */
  try{
    await hrAdvAutoDisburse(a,{post:true,stay:true});
  }catch(e){
    toast("تعذر الترحيل في النظامين: "+String((e&&e.message)||e),true);
  }
};

/* إلغاء ترحيل السلفة في النظامين (يشيل القيد + حركة العهدة/الخزنة) */
window.hrAdvUnpostBoth=async function(id){
  const a=(state.hrAdvances||[]).find(x=>x.id===id); if(!a) return;
  try{ if(typeof igAdvSyncFromCustody==="function") igAdvSyncFromCustody(); }catch(_){ }
  if(!can("hrAdvances","post")){ toast("لا تملك صلاحية إلغاء الترحيل",true); return; }
  const paid=((a.installments||[]).reduce((t,i)=>t+(+(i.actualPaid||i.paid||0)),0));
  if(paid>0.005){ toast("فيه أقساط اتخصمت — مينفعش إلغاء الترحيل",true); return; }
  if(!await askConfirm("إلغاء ترحيل السلفة "+hrAdvNoFull(a)+" للموظف "+hrEmpName(a.empId)+"؟\n\nهيتم حذف قيد المحاسبة وحركة "+(a.source==="custody"?"العهدة":a.source==="bank"?"البنك":"الخزنة")+" معًا. السلفة هترجع للحالة السابقة.",{title:"إلغاء الترحيل في النظامين",ok:"نعم، ألغِ الاتنين",danger:true})) return;
  try{
    /* 1) شيل قيد المحاسبة (GL) لو موجود */
    if(a.postedEntryId){
      try{
        const r=await sb.rpc("gl_unpost_entry_authorized",{p_entry_id:a.postedEntryId});
        if(r.error) throw r.error;
        await sb.from("gl_entry_lines").delete().eq("entry_id",a.postedEntryId);
        await sb.from("gl_entries").delete().eq("id",a.postedEntryId);
      }catch(e){ console.warn("GL unpost",e); }
    }
    /* 2) شيل حركة العهدة لو موجودة */
    const custIds=(a.custodyEntryIds||[]).concat(a.custodyEntryId?[a.custodyEntryId]:[]).filter(Boolean);
    for(const cid of custIds){
      try{
        const r=await sb.from("custody_entries").delete().eq("id",cid);
        if(r&&r.error) throw r.error;
      }catch(e){ console.warn("custody delete",e); }
    }
    /* 3) رجّع حالة السلفة لما كانت عليه */
    a.prevEntryNo=a.postedEntryNo||"";
    delete a.postedEntryId; delete a.postedEntryNo; delete a.postedAt;
    delete a.custodyEntryId; delete a.custodyEntryIds;
    delete a.disbursedAt; delete a.autoDisbursed; delete a.disbursePath;
    a.disbursedTotal=0;
    /* السلفة تفضّل في حالتها الأصلية: requested, approved, أو null */
    if(a.status==="disbursed") a.status="approved";
    a.unpostedAt=new Date().toISOString(); a.unpostedBy=((curU()||{}).no)||null;
    try{ if(window.custodyCache&&Array.isArray(custodyCache.entries)&&custIds.length) custodyCache.entries=custodyCache.entries.filter(e=>!custIds.includes(e.id)); }catch(_){}
    saveState(); try{ igSyncPushBg("hrAdvances",a); }catch(_){}
    try{ hrAudit("adv_unpost_both","إلغاء ترحيل كامل لسلفة "+hrAdvNoFull(a)+" — القيد "+a.prevEntryNo+" وحركة "+(custIds.length?"العهدة":"الصرف")); }catch(_){}
    try{ if(typeof custodyLoad==="function") custodyLoad(); }catch(_){}
    toast("✓ تم إلغاء الترحيل في النظامين");
    go("hrAdvances");
  }catch(e){
    toast("تعذر إلغاء الترحيل: "+String((e&&e.message)||e),true);
  }
};

/* تعديل السلفة inline في نفس السطر (مش modal) */
window.hrAdvEditInline=function(id){
  if(!can("hrAdvances","edit")){ toast("لا تملك صلاحية التعديل",true); return; }
  const a=(state.hrAdvances||[]).find(x=>x.id===id); if(!a) return;
  if(a.postedEntryNo){ toast("لا يمكن تعديل سلفة مُرحّلة — ألغِ الترحيل أولاً",true); return; }
  if(a.status==="disbursed"){ toast("لا يمكن تعديل سلفة مصروفة",true); return; }
  const tr=document.querySelector('tr[data-adv-id="'+id+'"]')||[...document.querySelectorAll('.hr-adv-tbl tbody tr')].find(r=>r.innerHTML.includes("hrAdvEditInline('"+id));
  if(!tr){ toast("تعذر العثور على صف السلفة",true); return; }
  if(tr.hasAttribute('data-original-html')){ toast("التعديل مفتوح بالفعل",true); return; }
  tr.setAttribute('data-original-html',tr.innerHTML);
  tr.setAttribute('data-adv-id',id);
  const _types=(state.hrAdvTypes||[]).map(t=>`<option value="${escapeAttr(t.id)}" ${t.id===a.advTypeId?'selected':''}>${escapeHtml((t.no||'')+" — "+(t.name||''))}</option>`).join('');
  const _emps=(state.hrEmployees||[]).map(e=>`<option value="${escapeAttr(e.id)}" ${e.id===a.empId?'selected':''}>${escapeHtml(e.name||'')}</option>`).join('');
  tr.style.background="#fffbea";
  tr.innerHTML=`
    <td colspan="9" style="padding:14px">
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;padding:10px;background:#fffbea;border:1.5px solid #e6c36b;border-radius:10px">
        <label class="fld"><span>الموظف</span><select class="inp" id="haE_emp_${id}">${_emps}</select></label>
        <label class="fld"><span>التاريخ</span><input class="inp" id="haE_date_${id}" type="date" value="${escapeAttr(a.date||'')}"></label>
        <label class="fld"><span>المبلغ</span><input class="inp" id="haE_amt_${id}" type="number" step="any" min="0" value="${a.amount||0}"></label>
        <label class="fld"><span>رقم السلفة</span><select class="inp" id="haE_type_${id}"><option value="">— بدون —</option>${_types}</select></label>
        <label class="fld" style="grid-column:1/-1"><span>البيان</span><input class="inp" id="haE_note_${id}" value="${escapeAttr(a.note||'')}"></label>
      </div>
      <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">
        <button class="btn primary sm" onclick="hrAdvEditInlineSave('${id}')">💾 حفظ</button>
        <button class="btn ghost sm" onclick="hrAdvEditInlineCancel('${id}')">↩ إلغاء التعديل</button>
        <span style="color:#78540a;font-size:11.5px;margin-inline-start:auto">تعديل inline — بدون فتح شاشة جديدة. المصدر وربطه بالعهدة/الخزنة مش قابلين للتعديل من هنا.</span>
      </div>
    </td>`;
};
window.hrAdvEditInlineCancel=function(id){
  const tr=document.querySelector('tr[data-adv-id="'+id+'"]'); if(!tr) return;
  if(tr.hasAttribute('data-original-html')){
    tr.innerHTML=tr.getAttribute('data-original-html');
    tr.removeAttribute('data-original-html');
    tr.removeAttribute('data-adv-id');
    tr.style.background="";
  }
};
window.hrAdvEditInlineSave=function(id){
  const a=(state.hrAdvances||[]).find(x=>x.id===id); if(!a) return;
  if(!can("hrAdvances","edit")){ toast("لا تملك صلاحية التعديل",true); return; }
  const g=k=>document.getElementById('haE_'+k+'_'+id)?.value||'';
  const emp=g('emp'), date=g('date'), amt=+g('amt')||0, typeId=g('type'), note=g('note').trim();
  if(!emp){ toast("اختر الموظف",true); return; }
  if(!(amt>0)){ toast("المبلغ يجب أن يكون أكبر من صفر",true); return; }
  if(!date){ toast("التاريخ غير صحيح",true); return; }
  const _lm=hrAdvLimitCheck(emp,amt,id); if(_lm){ toast(_lm,true); return; }
  const _t=(state.hrAdvTypes||[]).find(x=>x.id===typeId);
  const old={emp:a.empId,amt:a.amount,date:a.date};
  a.empId=emp; a.amount=amt; a.date=date; a.note=note;
  a.advTypeId=_t?_t.id:""; a.advTypeNo=_t?_t.no:""; a.advTypeName=_t?_t.name:"";
  a.updatedAt=new Date().toISOString();
  saveState(); try{ igSyncPushBg("hrAdvances",a); }catch(_){}
  try{ hrAudit("adv_edit","تعديل سلفة "+hrAdvNoFull(a)+" للموظف "+hrEmpName(emp)+" — من "+fmt(old.amt)+" إلى "+fmt(amt)); }catch(_){}
  toast("✓ تم حفظ التعديل");
  go("hrAdvances");
};
function hrAdvSchedForm(id){
  if(!can("hrAdvances","edit")){ toast("لا تملك صلاحية التعديل",true); return; }
  const a=(state.hrAdvances||[]).find(x=>x.id===id); if(!a) return;
  if((a.installments||[]).some(i=>i.deductedRun)){ toast("بدأ خصم الأقساط — لا يمكن إعادة الجدولة",true); return; }
  const curN=hrAdvInstCount(a)||3, curA=hrAdvInstAmount(a)||Math.round(((+a.amount||0)/curN)*100)/100;
  const curS=hrAdvInstStart(a)||hrAdvMonthEnd(a.date)||hrAdvMonthEnd(today());
  window.__hsTotal=Math.round((+a.amount||0)*100)/100; window.__hsCur=a.id;
  openModal("جدولة أقساط سلفة — "+hrEmpName(a.empId),`
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px">
    <label class="fld"><span>المبلغ</span><input class="inp" value="${fmt(a.amount)}" disabled></label>
    <label class="fld"><span>بداية احتساب السلفة *</span><input class="inp" id="hsStart" type="date" value="${escapeAttr(curS)}" onchange="try{hrAdvSchedSync()}catch(e){}"></label>
    <label class="fld"><span>عدد الأقساط *</span><input class="inp" id="hsN" type="number" min="1" max="60" step="1" value="${curN}" onchange="try{hrAdvSchedSync()}catch(e){}"></label>
    <label class="fld"><span>قيمة القسط *</span><input class="inp num" id="hsAmt" type="number" min="0" step="0.01" value="${curA}" onchange="try{hrAdvSchedSync(true)}catch(e){}"></label>
    <label class="fld"><span>تاريخ انتهاء السلفة</span><input class="inp" id="hsEnd" disabled></label>
  </div>
  <div class="chip warn" style="display:block;margin-top:8px">القسط بيتخصم من الراتب بس بعد صرف السلفة فعليًا. الخصم يبدأ من بداية الاحتساب، ومفيش قسط قبلها.</div>`,()=>{
    const st=document.querySelector("#hsStart").value, n=Math.round(+document.querySelector("#hsN").value), per=Math.round((+document.querySelector("#hsAmt").value)*100)/100;
    if(!/^\d{4}-\d{2}-\d{2}$/.test(st)){ toast("اختر بداية احتساب صحيحة",true); return false; }
    if(!(n>=1&&n<=60)){ toast("عدد الأقساط من 1 لـ 60",true); return false; }
    if(!(per>0)){ toast("قيمة القسط أكبر من صفر",true); return false; }
    const total=Math.round((+a.amount||0)*100), perC=Math.round(per*100), list=[]; let y=+st.slice(0,4), mo=+st.slice(5,7);
    for(let k=0;k<n;k++){ list.push({no:k+1,month:y+"-"+String(mo).padStart(2,"0"),amount:(k===n-1?Math.max(0,total-perC*(n-1)):perC)/100,start:st}); mo++; if(mo>12){ mo=1; y++; } }
    a.installments=list; a.instStart=st; a.instCount=n; a.instAmount=per; a.instEnd=hrAdvEndDate(a);
    saveState(); try{ igSyncPushBg("hrAdvances",a); }catch(_){ }
    try{ hrAudit("adv_sched","جدولة أقساط سلفة "+hrAdvNoFull(a)+" — "+n+" قسط × "+fmt(per)+" من "+st); }catch(_){ }
    toast("تم حفظ جدول الأقساط — بينتهي "+hrAdvEndDate(a)); go("hrAdvances"); return true; });
  setTimeout(()=>{ try{ hrAdvSchedSync(); }catch(_){ } },0);
}
function hrAdvSchedSync(fromAmt){
  try{
    const a0=(state.hrAdvances||[]).find(x=>x.id===(window.__hsCur||""));
  }catch(_){ }
  const nEl=document.getElementById("hsN"), aEl=document.getElementById("hsAmt"), sEl=document.getElementById("hsStart"), eEl=document.getElementById("hsEnd");
  if(!nEl||!aEl||!sEl||!eEl) return;
  const amt=window.__hsTotal||0, n=Math.round(+nEl.value)||0, st=sEl.value;
  if(!fromAmt&&n>0&&amt>0) aEl.value=(Math.round((amt/n)*100)/100);
  if(st&&n>0){ const d=new Date(st+"T00:00:00"); if(!isNaN(d.getTime())){ const ty=d.getFullYear(), tm=d.getMonth()+(n-1), lastDay=new Date(ty,tm+1,0).getDate(); const e=new Date(ty,tm,Math.min(d.getDate(),lastDay)); const p2=x=>String(x).padStart(2,"0"); eEl.value=e.getFullYear()+"-"+p2(e.getMonth()+1)+"-"+p2(e.getDate()); } }
}
function viewBotCaller(){
  return '<style>'+_bcCss()+'</style>'+
  '<div class="bc-wrap">'+
    '<div class="bc-head">'+
      '<div class="bc-h-l"><span class="bc-ic">🤖</span><div><h2>منادة البوت</h2><p>اكتب بالعربي اللي عايزه، البوت هيرد عليك فوراً</p></div></div>'+
      '<button class="bc-clear" onclick="bcClear()" title="مسح المحادثة">🗑 مسح</button>'+
    '</div>'+
    '<div class="bc-hints">'+
      '<div class="bc-h-title">💡 أمثلة سريعة (اضغط لإرسالها):</div>'+
      '<div class="bc-h-chips">'+
        _bcChip("رصيد عميل ويكادي","⚖ رصيد من ميزان المراجعة")+
        _bcChip("متأخرات عميل ويكادي","⚠ أقساط متأخرة")+
        _bcChip("شيكات مستحقة عميل ويكادي","🧾 أوراق قبض")+
        _bcChip("مبيعات ويكادي الشهر","💰 مبيعات الشهر")+
        _bcChip("مبيعات ويكادي السنة","💰 السنة")+
        _bcChip("ملخص اليوم","📅 ملخص اليوم")+
        _bcChip("متأخرات","📉 أكبر 10 متأخرات")+
        _bcChip("شيكات مستحقة","📅 شيكات الأسبوع الجاي")+
        _bcChip("مبيعات","🏆 أكبر 10 عملاء")+
      '</div>'+
    '</div>'+
    '<div class="bc-messages" id="bcMessages">'+_bcRenderHistory()+'</div>'+
    '<div class="bc-input-wrap">'+
      '<input type="text" id="bcInput" class="bc-input" placeholder="اكتب سؤالك هنا... مثال: رصيد عميل ويكادي" autocomplete="off">'+
      '<button class="bc-send" onclick="bcSend()">📤 إرسال</button>'+
    '</div>'+
    '<div class="bc-help">'+
      '<details><summary>📖 شوف كل الصيغ اللي البوت بيفهمها</summary>'+
      '<div class="bc-help-body">'+
        '<div class="bc-help-sec"><b>⚖ الرصيد من ميزان المراجعة:</b><code>رصيد [عميل/مورد] &lt;الاسم&gt;</code></div>'+
        '<div class="bc-help-sec"><b>⚠ الأقساط المتأخرة:</b><code>متأخرات [عميل] &lt;الاسم&gt;</code> · <code>متأخرات ويكادي تفصيلي</code> (جدول كل قسط)</div>'+
        '<div class="bc-help-sec"><b>🧾 أوراق القبض المستحقة:</b><code>شيكات مستحقة [عميل] &lt;الاسم&gt;</code> · <code>شيكات مستحقة</code> (الأسبوع الجاي)</div>'+
        '<div class="bc-help-sec"><b>💰 المبيعات في فترة:</b><code>مبيعات &lt;الاسم&gt; من 2026-01-01 لـ 2026-12-31</code><br>بدلاً من التاريخ تقدر تقول: <b>اليوم / أمس / الشهر / الشهر الماضي / الأسبوع / السنة</b></div>'+
        '<div class="bc-help-sec"><b>📅 ملخص اليوم:</b><code>ملخص اليوم</code> أو <code>ملخص النهاردة</code></div>'+
      '</div></details>'+
    '</div>'+
  '</div>';
}
function _bcChip(text, label){
  return '<button class="bc-chip" onclick="bcSendText(\''+text.replace(/'/g,"\\\\'")+'\')"><b>'+esc(label)+'</b><small>'+esc(text)+'</small></button>';
}
function _bcCss(){
  return `
    .bc-wrap{max-width:900px;margin:0 auto;font-family:Cairo,CairoEmb,'Segoe UI',Tahoma,Arial,sans-serif;display:flex;flex-direction:column;gap:12px;padding:10px}
    .bc-head{background:linear-gradient(135deg,#0a1a35,#1e3a72);color:#F4C542;padding:14px 18px;border-radius:14px;display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #d4a017;gap:10px;flex-wrap:wrap}
    .bc-h-l{display:flex;align-items:center;gap:12px}
    .bc-ic{font-size:30px}
    .bc-head h2{margin:0;font-size:18px;font-weight:900}
    .bc-head p{margin:2px 0 0;font-size:12px;color:#fde68a;font-weight:600}
    .bc-clear{background:rgba(255,255,255,.15);color:#fff;border:1px solid rgba(255,255,255,.3);padding:6px 14px;border-radius:9px;cursor:pointer;font-weight:700;font-family:inherit;font-size:12px}
    .bc-clear:hover{background:rgba(220,38,38,.3);border-color:#dc2626}
    .bc-hints{background:linear-gradient(135deg,#fffbea,#fef3c7);border:2px solid #d4a017;border-radius:12px;padding:12px}
    .bc-h-title{font-weight:900;color:#92400e;font-size:12.5px;margin-bottom:8px}
    .bc-h-chips{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:7px}
    .bc-chip{background:#fff;border:1.5px solid #fde68a;border-radius:10px;padding:8px 10px;text-align:right;cursor:pointer;font-family:inherit;transition:all .15s;display:flex;flex-direction:column;gap:2px}
    .bc-chip:hover{border-color:#d4a017;background:#fffbea;transform:translateY(-1px);box-shadow:0 3px 8px rgba(212,160,23,.2)}
    .bc-chip b{color:#92400e;font-size:12.5px;font-weight:800}
    .bc-chip small{color:#64748b;font-size:10.5px;font-weight:600}
    .bc-messages{background:#f8fafc;border:1px solid #e5e7eb;border-radius:12px;padding:12px;min-height:200px;max-height:55vh;overflow-y:auto;display:flex;flex-direction:column;gap:10px}
    .bc-msg{display:flex;gap:10px;animation:bcFade .25s}
    @keyframes bcFade{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}
    .bc-msg.user{flex-direction:row-reverse}
    .bc-msg-av{flex:0 0 36px;width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:900}
    .bc-msg.user .bc-msg-av{background:#1e40af;color:#fff}
    .bc-msg.bot .bc-msg-av{background:linear-gradient(135deg,#d4a017,#f59e0b);color:#fff}
    .bc-msg-body{flex:1;min-width:0}
    .bc-msg.user .bc-msg-body{background:#1e40af;color:#fff;padding:10px 14px;border-radius:14px 14px 4px 14px;max-width:70%}
    .bc-msg.bot .bc-msg-body{background:#fff;border:1px solid #e5e7eb;padding:12px 15px;border-radius:14px 14px 14px 4px;box-shadow:0 2px 6px rgba(0,0,0,.04)}
    .bc-msg-time{font-size:10px;color:#9ca3af;margin-top:4px}
    .bc-msg.user .bc-msg-time{color:#bfdbfe;text-align:left}
    .bc-reply pre{white-space:pre-wrap;font-family:inherit;margin:0;font-size:12.5px;line-height:1.7;color:#1f2937}
    .bc-reply .bc-num{display:inline-block;font-weight:900;font-variant-numeric:tabular-nums;direction:ltr;unicode-bidi:isolate;padding:1px 4px;border-radius:5px;white-space:nowrap}
    .bc-reply .bc-num-red{color:#b91c1c;background:#fee2e2}
    .bc-reply .bc-num-green{color:#047857;background:#d1fae5}
    .bc-reply .bc-num-blue{color:#1d4ed8;background:#dbeafe}
    .bc-reply .bc-num-orange{color:#b45309;background:#fef3c7}
    .bc-reply .bc-balance-main{display:inline-block;padding:5px 10px;border-radius:9px;font-size:14px;font-weight:900;border:1px solid currentColor}
    .bc-reply .bc-kpi{font-variant-numeric:tabular-nums}
    .bc-reply b{color:#92400e}
    .bc-reply .bc-table-wrap{width:100%;overflow-x:auto;margin-top:12px;border:1px solid #dbe3ef;border-radius:12px;background:#fff;box-shadow:0 3px 12px rgba(15,23,42,.06)}
    .bc-reply .bc-tbl{width:100%;min-width:440px;border-collapse:separate;border-spacing:0;font-size:12px;overflow:hidden}
    .bc-reply .bc-tbl th{background:linear-gradient(135deg,#10213f,#244675);color:#f8d56b;padding:11px 9px;text-align:right;font-weight:900;white-space:nowrap;border-bottom:2px solid #d4a017}
    .bc-reply .bc-tbl td{padding:10px 9px;border-bottom:1px solid #edf1f6;color:#263449;white-space:nowrap}
    .bc-reply .bc-tbl tbody tr:nth-child(even) td{background:#f7f9fc}
    .bc-reply .bc-tbl tbody tr:hover td{background:#fff8e5}
    .bc-reply .bc-tbl .bc-order-no{font-weight:900;color:#1d4ed8}
    .bc-reply .bc-tbl .bc-invoice-total{font-weight:800;color:#334155;font-variant-numeric:tabular-nums;direction:ltr;text-align:right}
    .bc-reply .bc-tbl .bc-due-date{color:#475569;font-weight:700}
    .bc-reply .bc-tbl .bc-overdue-value{color:#b91c1c;background:#fff1f2!important;font-weight:900;font-variant-numeric:tabular-nums;direction:ltr;text-align:right}
    .bc-reply .bc-tbl tfoot td{background:#fff7df;color:#78350f;font-weight:900;border-top:2px solid #e8c45a;border-bottom:0}
    .bc-reply .bc-overdue-summary{display:flex;flex-wrap:wrap;gap:7px;margin:8px 0 2px}
    .bc-reply .bc-overdue-summary span{display:inline-flex;gap:5px;align-items:center;padding:6px 10px;border-radius:8px;background:#f1f5f9;color:#334155;font-size:11px;font-weight:800}
    .bc-reply .bc-overdue-summary .bc-overdue-total{background:#fee2e2;color:#991b1b}

    .bc-reply .bc-api-table-card{margin-top:12px;border:1px solid #d9e2ef;border-radius:14px;overflow:hidden;background:#fff;box-shadow:0 5px 18px rgba(15,23,42,.08)}
    .bc-reply .bc-api-table-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:12px 14px;background:linear-gradient(135deg,#10213f,#244675);color:#fff}
    .bc-reply .bc-api-table-head strong{font-size:13px;color:#f8d56b}
    .bc-reply .bc-api-table-head small{font-size:10px;color:#dbeafe}
    .bc-reply .bc-api-table-scroll{width:100%;overflow-x:auto}
    .bc-reply .bc-api-table{width:100%;min-width:560px;border-collapse:separate;border-spacing:0;font-size:12px}
    .bc-reply .bc-api-table th{background:#edf3fb;color:#183153;padding:11px 10px;text-align:right;white-space:nowrap;border-bottom:1px solid #dbe3ef}
    .bc-reply .bc-api-table td{padding:11px 10px;border-bottom:1px solid #edf1f6;color:#263449;white-space:nowrap}
    .bc-reply .bc-api-table tbody tr:nth-child(even) td{background:#f8fafc}
    .bc-reply .bc-api-table .api-order{font-weight:900;color:#1d4ed8}
    .bc-reply .bc-api-table .api-money{direction:ltr;unicode-bidi:isolate;text-align:left;font-variant-numeric:tabular-nums;font-weight:800}
    .bc-reply .bc-api-table .api-overdue{color:#b91c1c;background:#fff1f2!important;font-weight:900}
    .bc-reply .bc-api-table tfoot td{background:#fff7df;color:#78350f;font-weight:900;border-top:2px solid #e8c45a}
    .bc-reply .bc-api-reconcile{display:flex;flex-wrap:wrap;gap:7px;margin-top:10px}
    .bc-reply .bc-api-reconcile span{padding:7px 10px;border-radius:9px;background:#f1f5f9;color:#334155;font-size:11px;font-weight:800}
    .bc-reply .bc-api-reconcile .ok{background:#dcfce7;color:#166534}
    .bc-reply .bc-api-reconcile .warn{background:#fee2e2;color:#991b1b}

    @media(max-width:600px){.bc-reply .bc-tbl{font-size:11px}.bc-reply .bc-tbl th,.bc-reply .bc-tbl td{padding:8px 7px}}
    .bc-reply .bc-kpi{display:inline-block;background:#fef3c7;color:#92400e;padding:4px 10px;border-radius:999px;font-weight:800;margin:3px 3px 0 0;font-size:11px}
    .bc-empty{text-align:center;color:#94a3b8;padding:30px;font-size:13px}
    .bc-input-wrap{display:flex;gap:8px;background:#fff;border:2px solid #d4a017;border-radius:12px;padding:6px;box-shadow:0 2px 10px rgba(0,0,0,.06)}
    .bc-input{flex:1;border:0;outline:0;padding:10px 12px;font-family:inherit;font-size:14px;background:transparent;color:#0a1a35}
    .bc-input:focus{background:#fffbea}
    .bc-send{background:linear-gradient(135deg,#d4a017,#f59e0b);color:#fff;border:0;padding:10px 20px;border-radius:9px;font-weight:900;cursor:pointer;font-family:inherit;font-size:13px}
    .bc-send:hover{background:linear-gradient(135deg,#b8890f,#d97706)}
    .bc-send:disabled{opacity:.5}
    .bc-help{font-size:12px;color:#64748b}
    .bc-help summary{cursor:pointer;color:#0088cc;font-weight:700}
    .bc-help-body{padding:10px 0 0;font-size:11.5px;line-height:1.8}
    .bc-help-sec{margin-bottom:8px}
    .bc-help-sec code{background:#f1f5f9;color:#0a1a35;padding:2px 7px;border-radius:5px;font-size:11px;font-family:monospace}
    .bc-loading{display:inline-flex;gap:4px;padding:4px 8px}
    .bc-loading span{width:7px;height:7px;background:#d4a017;border-radius:50%;animation:bcBlink 1s infinite}
    .bc-loading span:nth-child(2){animation-delay:.2s}
    .bc-loading span:nth-child(3){animation-delay:.4s}
    @keyframes bcBlink{0%,80%,100%{opacity:.3}40%{opacity:1}}
    @media(max-width:600px){.bc-hints .bc-h-chips{grid-template-columns:1fr 1fr}.bc-msg.user .bc-msg-body{max-width:85%}}
  `;
}
function _bcRenderHistory(){
  if(!botCallerHistory.length) return '<div class="bc-empty">💬 ابدأ المحادثة — اضغط على أي مثال فوق أو اكتب سؤالك تحت</div>';
  return botCallerHistory.map(m=>{
    var time=new Date(m.ts).toLocaleTimeString("ar-EG-u-nu-latn",{hour:"2-digit",minute:"2-digit"});
    if(m.who==="user") return '<div class="bc-msg user"><div class="bc-msg-av">👤</div><div class="bc-msg-body">'+esc(m.text)+'<div class="bc-msg-time">'+time+'</div></div></div>';
    return '<div class="bc-msg bot"><div class="bc-msg-av">🤖</div><div class="bc-msg-body"><div class="bc-reply">'+m.html+'</div><div class="bc-msg-time">'+time+'</div></div></div>';
  }).join("");
}
function _bcColorizeReplyNumbers(html, question){
  try{
    var doc=new DOMParser().parseFromString('<div id="bcColorRoot">'+String(html||'')+'</div>','text/html');
    var root=doc.getElementById('bcColorRoot');
    if(!root) return html;
    var walker=doc.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    var nodes=[]; while(walker.nextNode()) nodes.push(walker.currentNode);
    var numberRe=/(?<![\w/])[-+]?\d{1,3}(?:,\d{3})+(?:\.\d+)?|(?<![\w/])[-+]?\d+(?:\.\d+)?/g;
    nodes.forEach(function(node){
      var value=node.nodeValue||'';
      if(!/[0-9]/.test(value)) return;
      var parent=node.parentElement;
      if(parent && /^(SCRIPT|STYLE|CODE)$/.test(parent.tagName)) return;
      var frag=doc.createDocumentFragment(), last=0, match, changed=false;
      numberRe.lastIndex=0;
      while((match=numberRe.exec(value))){
        var token=match[0], start=match.index, end=start+token.length;
        // لا نلوّن أجزاء التواريخ أو أرقام الوقت.
        if((value[start-1]==='-' || value[end]==='-') || (value[start-1]===':' || value[end]===':')) continue;
        var before=value.slice(Math.max(0,start-45),start);
        var context=(parent ? parent.textContent : value);
        var cls='bc-num-blue';
        if(/متأخر|متاخر|مستحق|مدين/.test(before) || (/متأخر|متاخر/.test(context))) cls='bc-num-red';
        else if(/دائن|محصل|تحصيل|مدفوع|إيراد|ايراد/.test(before)) cls='bc-num-green';
        else if(/رصيد/.test(before)) cls=(Number(token.replace(/,/g,''))<0?'bc-num-red':'bc-num-green');
        else if(/عدد|أقساط|اقساط|سجل|عميل|عملاء|يوم/.test(before)) cls='bc-num-orange';
        frag.appendChild(doc.createTextNode(value.slice(last,start)));
        var span=doc.createElement('span');
        span.className='bc-num '+cls;
        span.textContent=token;
        if(/رصيد/.test(before)) span.className+=' bc-balance-main';
        frag.appendChild(span);
        last=end; changed=true;
      }
      if(changed){ frag.appendChild(doc.createTextNode(value.slice(last))); node.parentNode.replaceChild(frag,node); }
    });
    return root.innerHTML;
  }catch(e){ console.warn('BC number formatting skipped',e); return html; }
}
function bindBotCaller(){
  var inp=document.getElementById("bcInput"); if(!inp) return;
  inp.addEventListener("keydown",function(e){ if(e.key==="Enter"){ e.preventDefault(); bcSend(); } });
  setTimeout(function(){ inp.focus(); var box=document.getElementById("bcMessages"); if(box) box.scrollTop=box.scrollHeight; },100);
}
async function bcClear(){ if(!await askConfirm("مسح كل المحادثة؟")) return; botCallerHistory=[]; var el=document.getElementById("bcMessages"); if(el) el.innerHTML=_bcRenderHistory(); }
function bcSend(){ var inp=document.getElementById("bcInput"); if(!inp) return; var t=inp.value.trim(); if(!t) return; inp.value=""; bcSendText(t); }

async function _bcGetApiAccessToken(){
  try{
    if(typeof sb === "undefined" || !sb.auth || !sb.auth.getSession) return "";
    var sessionResult=await sb.auth.getSession();
    var session=sessionResult&&sessionResult.data&&sessionResult.data.session;
    var token=session&&session.access_token||"";
    if(!token || (session.expires_at && session.expires_at*1000 <= Date.now()+30000)){
      var refreshed=await sb.auth.refreshSession();
      if(!refreshed.error && refreshed.data && refreshed.data.session){
        token=refreshed.data.session.access_token||"";
      }
    }
    return String(token||"");
  }catch(_){ return ""; }
}
function _bcGetApiIdentity(){
  var u="", c="";
  try{
    if(window.CUR_USER && window.CUR_USER.user_no) u=String(window.CUR_USER.user_no);
    if(window.CUR_CO) c=String(window.CUR_CO);
  }catch(_){}
  if(!u){
    var ue=document.getElementById("loginUserNo");
    u=String(ue&&ue.value||"").trim();
  }
  if(!c){
    var ce=document.getElementById("loginCompany");
    c=String(ce&&ce.value||"01").trim();
  }
  return {u:u,c:c||"01"};
}
function _bcRenderApiOverdueTable(payload){
  var t=payload&&payload.table;
  if(!t || t.type!=="overdue_installments") return null;
  var rows=Array.isArray(t.rows)?t.rows:[];
  var escv=function(v){return esc(String(v==null?"":v));};
  var money=function(v){return Number(v||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});};
  var body=rows.map(function(r){
    return '<tr>'+
      '<td class="api-order">'+escv(r.order_no||"—")+'</td>'+
      '<td class="api-money">'+money(r.invoice_total)+'</td>'+
      '<td>'+escv(r.due_date||"—")+'</td>'+
      '<td class="api-money api-overdue">'+money(r.overdue_amount)+'</td>'+
    '</tr>';
  }).join("");
  var reconciled=!!t.reconciled;
  var html='<pre>📋 <b>'+escv(t.title||"تفاصيل الأقساط المتأخرة")+'</b></pre>'+
    '<div class="bc-api-table-card">'+
      '<div class="bc-api-table-head"><strong>تفاصيل كل قسط متأخر</strong><small>عدد الأقساط: '+Number(t.count||rows.length)+'</small></div>'+
      '<div class="bc-api-table-scroll"><table class="bc-api-table">'+
        '<thead><tr><th>رقم أمر البيع</th><th>إجمالي الفاتورة (ج.م)</th><th>تاريخ الاستحقاق</th><th>القيمة المتأخرة (ج.م)</th></tr></thead>'+
        '<tbody>'+body+'</tbody>'+
        '<tfoot><tr><td colspan="3">إجمالي القيمة المتأخرة</td><td class="api-money api-overdue">'+money(t.total)+'</td></tr></tfoot>'+
      '</table></div></div>'+
      '<div class="bc-api-reconcile">'+
        '<span>🧾 عدد الأقساط: '+Number(t.count||rows.length)+'</span>'+
        '<span>💰 إجمالي التفاصيل: '+money(t.total)+' ج.م</span>'+
        '<span>📌 إجمالي الملخص: '+money(t.snapshot_total)+' ج.م</span>'+
        (reconciled?'<span class="ok">✓ الإجمالي مطابق</span>':'<span class="warn">⚠ يوجد فرق: '+money(Number(t.snapshot_total||0)-Number(t.total||0))+' ج.م</span>')+
      '</div>';
  return html;
}
function _bcRenderApiCustomTable(payload){
  var t=payload&&payload.table;
  if(!t||t.type!=="custom") return null;
  var cols=Array.isArray(t.columns)?t.columns:[], rows=Array.isArray(t.rows)?t.rows:[];
  var e=function(v){return esc(String(v==null?"":v));};
  var money=function(v){return Number(v||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});};
  var head=cols.map(function(c){return '<th>'+e(c.label)+'</th>';}).join("");
  var body=rows.map(function(r){return '<tr>'+cols.map(function(c){var v=r[c.key];return c.type==="money"?'<td class="api-money">'+money(v)+'</td>':'<td>'+e(v)+'</td>';}).join("")+'</tr>';}).join("");
  return '<div class="bc-api-table-card"><div class="bc-api-table-head"><strong>'+e(t.title||"")+'</strong><small>عدد الصفوف: '+Number(t.count||rows.length)+'</small></div><div class="bc-api-table-scroll"><table class="bc-api-table"><thead><tr>'+head+'</tr></thead><tbody>'+body+'</tbody></table></div></div>';
}
async function _bcFetchOverdueDetail(question, history){
  var who=_bcGetApiIdentity();
  if(!who.c) throw new Error("لم يتم تحديد الشركة الحالية.");
  var accessToken=await _bcGetApiAccessToken();
  if(!accessToken) throw new Error("جلسة الدخول غير متاحة. سجّل الدخول مرة أخرى.");
  var url=SB_URL+"/functions/v1/app-chat-ai";
  var response=await fetch(url,{
    method:"POST",
    headers:{
      "Content-Type":"application/json",
      "Authorization":"Bearer "+accessToken,
      "apikey":SB_KEY,
      "x-company-id":who.c
    },
    body:JSON.stringify({question:question,userNo:who.u,company:who.c,history:(history||[]).slice(-8).map(function(m){return {who:m.who,text:m.text||''};})})
  });
  var payload=await response.json();
  if(!response.ok || payload.error) throw new Error(payload.error||payload.text||"تعذر الاتصال بخدمة تفاصيل المتأخرات");
  var tableHtml=_bcRenderApiOverdueTable(payload)||_bcRenderApiCustomTable(payload);
  if(tableHtml) return ((payload.text&&!(payload.table&&payload.table.type==="custom"))?'<pre>'+esc(payload.text)+'</pre>':'')+tableHtml;
  return payload.text?'<pre>'+esc(payload.text)+'</pre>':"لم يتم إرجاع نتيجة من المساعد.";
}

async function bcSendText(text){
  botCallerHistory.push({who:"user",text:text,ts:Date.now()});
  var box=document.getElementById("bcMessages"); if(!box) return;
  box.innerHTML=_bcRenderHistory();
  // add loading
  box.insertAdjacentHTML("beforeend",'<div class="bc-msg bot" id="bcLoadMsg"><div class="bc-msg-av">🤖</div><div class="bc-msg-body"><div class="bc-loading"><span></span><span></span><span></span></div></div></div>');
  box.scrollTop=box.scrollHeight;
  try{
    var parsedLocal = bcParseIntent(text);
    var isOverdueDetail = /متاخر|متأخر/.test(bcNorm(text)) && /تفصيلي|تفاصيل|بالتفصيل|تفصيل|كشف|جدول/.test(bcNorm(text));
    var isNaturalFollowup = /^(طب|طيب|وكمان|وماذا|ليه|ازاي|اعرض|هات|كمل)/.test(bcNorm(text));
    var needsAiUnderstanding = parsedLocal.intent === "unknown" || isNaturalFollowup || isOverdueDetail;
    var html = needsAiUnderstanding
      ? await _bcFetchOverdueDetail(text, botCallerHistory.slice(-8))
      : await bcAnswer(text);
    html = _bcColorizeReplyNumbers(html, text);
    var lm=document.getElementById("bcLoadMsg"); if(lm) lm.remove();
    botCallerHistory.push({who:"bot",html:html,ts:Date.now()});
    box.innerHTML=_bcRenderHistory();
    box.scrollTop=box.scrollHeight;
  }catch(e){
    var lm2=document.getElementById("bcLoadMsg"); if(lm2) lm2.remove();
    botCallerHistory.push({who:"bot",html:'<pre style="color:#dc2626">❌ '+esc(e.message||e)+'</pre>',ts:Date.now()});
    box.innerHTML=_bcRenderHistory();
  }
}

// ============ Intent Parser (نفس منطق Telegram bot) ============
function bcNorm(s){ return String(s||"").replace(/[ً-ٰٟ]/g,"").replace(/[إأآا]/g,"ا").replace(/[ىي]/g,"ي").replace(/ة/g,"ه").toLowerCase().trim(); }
function bcParseIntent(text){
  var t=bcNorm(text), raw=text.trim();
  if(/مساعده|اوامر|^help/.test(t)) return {intent:"help"};
  if(/ملخص اليوم|ملخص النهارده/.test(t)) return {intent:"today"};
  if(/مبيعات/.test(t)) return {intent:"sales",target:bcExtractName(raw),range:bcParseRange(raw)};
  if(/شيكات/.test(t)) return {intent:"cheques",target:bcExtractName(raw)};
  if(/متاخر|متأخر/.test(t)) return {intent:"overdue",target:bcExtractName(raw)};
  if(/رصيد/.test(t)) return {intent:"balance",target:bcExtractName(raw)};
  return {intent:"unknown"};
}
function bcExtractName(text){
  return text.replace(/رصيد|متاخر(ات)?|متأخر(ات)?|اقساط|أقساط|قسط|تفصيلي|تفصيلا|بالتفصيل|تفاصيل|شيكات?|مستحقه|مستحقة|مبيعات|عميل|مورد|ميزان|اوراق|قبض|دفع/gi," ")
    .replace(/من\s*\d{4}-\d{2}-\d{2}|الى\s*\d{4}-\d{2}-\d{2}|لـ?\s*\d{4}-\d{2}-\d{2}/g," ")
    .replace(/الشهر الماضي|الشهر الفات|الشهر|السنه|السنة|العام|الاسبوع|الأسبوع|امس|أمس|اليوم|النهارده|النهاردة/g," ")
    .replace(/\s+/g," ").trim();
}
function bcParseRange(text){
  var t=bcNorm(text), now=new Date(), ymd=function(d){return d.toISOString().slice(0,10);};
  var dates=text.match(/\d{4}-\d{2}-\d{2}/g);
  if(dates&&dates.length>=2) return {from:dates[0],to:dates[1],label:dates[0]+" → "+dates[1]};
  if(dates&&dates.length===1&&/من/.test(t)) return {from:dates[0],to:ymd(now),label:dates[0]+" → "+ymd(now)};
  if(/الشهر الماضي|الشهر الفات/.test(t)){ var f=new Date(now.getFullYear(),now.getMonth()-1,1), l=new Date(now.getFullYear(),now.getMonth(),0); return {from:ymd(f),to:ymd(l),label:"الشهر الماضي"}; }
  if(/الشهر/.test(t)){ var f2=new Date(now.getFullYear(),now.getMonth(),1); return {from:ymd(f2),to:ymd(now),label:"الشهر الحالي"}; }
  if(/السنه|السنة|العام/.test(t)){ var f3=new Date(now.getFullYear(),0,1); return {from:ymd(f3),to:ymd(now),label:"السنة"}; }
  if(/الاسبوع/.test(t)){ var d=new Date(now); d.setDate(now.getDate()-7); return {from:ymd(d),to:ymd(now),label:"آخر أسبوع"}; }
  if(/امس|أمس/.test(t)){ var d2=new Date(now); d2.setDate(now.getDate()-1); var s=ymd(d2); return {from:s,to:s,label:"أمس"}; }
  if(/اليوم|النهارده|النهاردة/.test(t)){ var s2=ymd(now); return {from:s2,to:s2,label:"اليوم"}; }
  // default: الشهر الحالي
  var first=new Date(now.getFullYear(),now.getMonth(),1);
  return {from:ymd(first),to:ymd(now),label:"الشهر الحالي"};
}

// ============ Answerer (client-side, يستخدم state المحمل) ============
async function bcAnswer(text){
  var p=bcParseIntent(text);
  var money=function(n){return Number(n||0).toLocaleString("en-US",{maximumFractionDigits:2});};
  switch(p.intent){
    case "help":
      return '<pre>🤖 الصيغ اللي بفهمها:\n\n• رصيد عميل &lt;الاسم&gt; — من ميزان المراجعة\n• متأخرات عميل &lt;الاسم&gt; — الأقساط المتأخرة\n• شيكات مستحقة عميل &lt;الاسم&gt; — أوراق القبض\n• مبيعات &lt;الاسم&gt; الشهر / السنة / من تاريخ لـ تاريخ\n• ملخص اليوم</pre>';

    case "balance": {
      if(!p.target) return '<pre>اكتب اسم العميل: <b>رصيد ويكادي</b></pre>';
      var party = bcFindParty(p.target);
      if(!party) return '<pre style="color:#dc2626">❌ مفيش طرف اسمه "'+esc(p.target)+'"</pre>';
      // رصيد من ميزان المراجعة = مجموع (مدين-دائن) على الحساب
      var acc = bcFindAccountFor(party);
      var tb = bcComputeTB(party, acc);
      return '<pre>'+(party.kind==="customer"?"👤":"🏭")+' <b>'+esc(party.name)+'</b>\n(من ميزان المراجعة)\n━━━━━━━━━━━━━━━━━\n</pre>'+
        '<span class="bc-kpi">↑ مدين: '+money(tb.dr)+'</span>'+
        '<span class="bc-kpi">↓ دائن: '+money(tb.cr)+'</span>'+
        '<span class="bc-kpi" style="background:'+(tb.bal<0?'#fee2e2':'#dcfce7')+';color:'+(tb.bal<0?'#991b1b':'#166534')+'">⚖ الرصيد: '+money(tb.bal)+' ج.م</span>';
    }

    case "overdue": {
      var rows = bcOverdueRows(p.target);
      if(!rows.length){
        if(p.target){
          var party2=bcFindParty(p.target);
          return '<pre style="color:#16a34a">✓ '+(party2?'العميل '+esc(party2.name):'الاسم ده')+' مفيش عليه أقساط متأخرة</pre>';
        }
        return '<pre style="color:#16a34a">✓ مفيش أقساط متأخرة دلوقتي</pre>';
      }
      var total = rows.reduce(function(a,r){return a+(+r.remaining||0);},0);
      var title = p.target ? ('أقساط متأخرة — '+esc(bcFindParty(p.target)?.name||p.target)) : 'أكبر العملاء عليهم متأخرات';
      var cols = p.target ? ['#','العميل','أمر البيع','الاستحقاق','المتبقي','أيام التأخير'] : ['#','العميل','عدد الأقساط','إجمالي المتأخر'];
      var body;
      if(p.target){
        var detailRows=rows.slice().sort(function(a,b){return String(a.due||"").localeCompare(String(b.due||""))||String(a.orderNo||"").localeCompare(String(b.orderNo||""),undefined,{numeric:true});});
        var detailBody=detailRows.map(function(r){
          return '<tr><td class="bc-order-no">'+esc(r.orderNo||"—")+'</td><td class="bc-invoice-total">'+money(r.total||0)+'</td><td class="bc-due-date">'+esc(r.due||"—")+'</td><td class="bc-overdue-value">'+money(r.remaining)+'</td></tr>';
        }).join("");
        var detailCount=detailRows.length;
        var detailTotal=detailRows.reduce(function(a,r){return a+(+r.remaining||0);},0);
        var invoiceTotalsByOrder={}; detailRows.forEach(function(r){var k=String(r.orderNo||r.orderId||""); if(!Object.prototype.hasOwnProperty.call(invoiceTotalsByOrder,k)) invoiceTotalsByOrder[k]=+r.total||0;});
        var detailInvoiceTotal=Object.keys(invoiceTotalsByOrder).reduce(function(a,k){return a+invoiceTotalsByOrder[k];},0);
        var detailTitle='تفاصيل الأقساط المتأخرة — '+esc(bcFindParty(p.target)?.name||p.target);
        return '<pre>📋 <b>'+detailTitle+'</b>\nكل صف يمثل قسطًا متأخرًا، والقيمة المتأخرة هي المتبقي من هذا القسط.</pre>'+
          '<div class="bc-overdue-summary"><span>📄 عدد الأقساط: '+detailCount+'</span><span>🧾 إجمالي الفواتير المرتبطة: '+money(detailInvoiceTotal)+' ج.م</span><span class="bc-overdue-total">⚠ إجمالي المتأخرات: '+money(detailTotal)+' ج.م</span></div>'+
          '<div class="bc-table-wrap"><table class="bc-tbl"><thead><tr><th>رقم أمر البيع</th><th>إجمالي الفاتورة (ج.م)</th><th>تاريخ الاستحقاق</th><th>القيمة المتأخرة (ج.م)</th></tr></thead><tbody>'+detailBody+'</tbody><tfoot><tr><td colspan="3">إجمالي القيمة المتأخرة</td><td class="bc-overdue-value">'+money(detailTotal)+'</td></tr></tfoot></table></div>';
      } else {
        // group by customer
        var byCust={}; rows.forEach(function(r){var c=r.customer||"—"; (byCust[c]=byCust[c]||{n:0,s:0}).n++; byCust[c].s+=r.remaining;});
        var arr = Object.keys(byCust).map(function(c){return {c:c,n:byCust[c].n,s:byCust[c].s};}).sort(function(a,b){return b.s-a.s;}).slice(0,15);
        body = arr.map(function(x,i){return '<tr><td>'+(i+1)+'</td><td><b>'+esc(x.c)+'</b></td><td>'+x.n+'</td><td>'+money(x.s)+'</td></tr>';}).join("");
      }
      return '<pre>⚠ <b>'+title+'</b>\n📊 الإجمالي: '+money(total)+' ج.م\n━━━━━━━━━━━━━━━━━\n</pre>'+
        '<table class="bc-tbl"><thead><tr>'+cols.map(function(c){return '<th>'+c+'</th>';}).join("")+'</tr></thead><tbody>'+body+'</tbody></table>';
    }

    case "cheques": {
      var rows2 = bcChequesRows(p.target);
      if(!rows2.length) return '<pre style="color:#16a34a">✓ '+(p.target?'العميل '+esc(p.target)+' ':'')+'مفيش شيكات مستحقة</pre>';
      var total2=rows2.reduce(function(a,r){return a+(+r.amount||0);},0);
      var title2 = p.target ? ('أوراق قبض مستحقة — '+esc(p.target)) : 'شيكات الأسبوع الجاي';
      var body2 = rows2.slice(0,30).map(function(r,i){
        return '<tr><td>'+(i+1)+'</td><td>'+esc(r.customer||"—")+'</td><td>'+esc(r.refNo||"—")+'</td><td>'+esc(r.bankDrawn||"—")+'</td><td>'+esc(r.dueDate||"—")+'</td><td>'+money(r.amount)+'</td></tr>';
      }).join("");
      return '<pre>🧾 <b>'+title2+'</b>\n📊 العدد: '+rows2.length+' · الإجمالي: '+money(total2)+' ج.م\n━━━━━━━━━━━━━━━━━\n</pre>'+
        '<table class="bc-tbl"><thead><tr><th>#</th><th>العميل</th><th>رقم الشيك</th><th>البنك</th><th>الاستحقاق</th><th>القيمة</th></tr></thead><tbody>'+body2+'</tbody></table>';
    }

    case "sales": {
      var r=p.range||{};
      var rows3 = bcSalesRows(p.target, r.from, r.to);
      if(!rows3.length) return '<pre>⭕ مفيش مبيعات '+(p.target?'للعميل '+esc(p.target)+' ':'')+'في الفترة ('+esc(r.label||'')+')</pre>';
      var total3 = rows3.reduce(function(a,o){return a+(+o.net||0);},0);
      var weight = rows3.reduce(function(a,o){return a+(+o.weight||0);},0);
      if(p.target){
        var body3 = rows3.slice(0,30).map(function(o,i){
          return '<tr><td>'+(i+1)+'</td><td>'+esc(o.date||"—")+'</td><td>'+esc(o.orderNo||"—")+'</td><td>'+(o.weight?money(o.weight):"—")+'</td><td>'+money(o.net)+'</td></tr>';
        }).join("");
        return '<pre>💰 <b>مبيعات العميل: '+esc(p.target)+'</b>\n📅 '+esc(r.label||"")+'\n📊 عدد الأوامر: '+rows3.length+(weight?('\n⚖ الوزن: '+money(weight)+' طن'):'')+'\n💵 الإجمالي: '+money(total3)+' ج.م\n━━━━━━━━━━━━━━━━━\n</pre>'+
          '<table class="bc-tbl"><thead><tr><th>#</th><th>التاريخ</th><th>أمر البيع</th><th>الوزن (طن)</th><th>القيمة (ج.م)</th></tr></thead><tbody>'+body3+'</tbody></table>';
      } else {
        // group by customer
        var byC={}; rows3.forEach(function(o){var c=o.customer||"—"; (byC[c]=byC[c]||{n:0,s:0,w:0}).n++; byC[c].s+=(+o.net||0); byC[c].w+=(+o.weight||0);});
        var arr2=Object.keys(byC).map(function(c){return {c:c,n:byC[c].n,s:byC[c].s,w:byC[c].w};}).sort(function(a,b){return b.s-a.s;}).slice(0,15);
        var body4=arr2.map(function(x,i){return '<tr><td>'+(i+1)+'</td><td><b>'+esc(x.c)+'</b></td><td>'+x.n+'</td><td>'+(x.w?money(x.w):"—")+'</td><td>'+money(x.s)+'</td></tr>';}).join("");
        return '<pre>💰 <b>أكبر العملاء — المبيعات</b>\n📅 '+esc(r.label||"")+'\n💵 الإجمالي: '+money(total3)+' ج.م\n━━━━━━━━━━━━━━━━━\n</pre>'+
          '<table class="bc-tbl"><thead><tr><th>#</th><th>العميل</th><th>عدد الأوامر</th><th>الوزن</th><th>المبيعات</th></tr></thead><tbody>'+body4+'</tbody></table>';
      }
    }

    case "today": {
      var t=new Date().toISOString().slice(0,10);
      var so=(state.saleOrders||[]).filter(function(o){return String(o.date||"").slice(0,10)===t;});
      var soT=so.reduce(function(a,o){return a+(+o.totalValue||+o.net||0);},0);
      var coll=0, chqN=0, chqT=0;
      (state.treasuryEntries||[]).forEach(function(e){
        var d=String(e.date||"").slice(0,10), dd=String(e.dueDate||"").slice(0,10);
        if(e.direction==="in"&&e.entryKind!=="gl"&&d===t) coll+=(+e.amount||0);
        if(e.method==="bank"&&dd===t){ chqN++; chqT+=(+e.amount||0); }
      });
      return '<pre>📅 <b>ملخص اليوم '+t+'</b>\n━━━━━━━━━━━━━━━━━\n</pre>'+
        '<span class="bc-kpi">📝 أوامر: '+so.length+' ('+money(soT)+' ج.م)</span>'+
        '<span class="bc-kpi">↓ تحصيلات: '+money(coll)+' ج.م</span>'+
        '<span class="bc-kpi">🧾 شيكات اليوم: '+chqN+' ('+money(chqT)+')</span>';
    }

    default:
      return '<pre style="color:#b91c1c">❓ مش فاهم السؤال.\n\nجرّب:\n• <b>رصيد ويكادي</b>\n• <b>متأخرات ويكادي</b>\n• <b>شيكات مستحقة ويكادي</b>\n• <b>مبيعات ويكادي الشهر</b></pre>';
  }
}

// ============ Helpers للبحث في state ============
function bcFindParty(name){
  if(!name) return null;
  var n = bcNorm(name);
  var cs = (state.customers||[]).filter(function(x){return bcNorm(x.name||"").indexOf(n)>=0;});
  if(cs.length){ var ex=cs.find(function(x){return bcNorm(x.name)===n;}); return {kind:"customer",...(ex||cs[0])}; }
  var sup = (state.suppliers||[]).filter(function(x){return bcNorm(x.name||"").indexOf(n)>=0;});
  if(sup.length){ var ex2=sup.find(function(x){return bcNorm(x.name)===n;}); return {kind:"supplier",...(ex2||sup[0])}; }
  return null;
}
function bcFindAccountFor(party){
  // لو الـcustomer عنده account_id
  if(party.accountId) return party.accountId;
  // ابحث في الحسابات
  try{
    var accs=(glState&&glState.accounts)||[];
    var n = bcNorm(party.name);
    var a = accs.find(function(x){return bcNorm(x.account_name||"").indexOf(n)>=0;});
    return a?a.id:null;
  }catch(e){ return null; }
}
function bcComputeTB(party, accId){
  try{
    var lines=(glState&&glState.lines)||[], entries=(glState&&glState.entries)||[];
    var postedIds=new Set(entries.filter(function(e){return e.status==="posted";}).map(function(e){return e.id;}));
    var dr=0, cr=0;
    if(accId){
      lines.forEach(function(l){ if(l.account_id===accId && postedIds.has(l.entry_id)){ dr+=(+l.debit||0); cr+=(+l.credit||0); }});
    } else {
      // fallback: search in description
      var n=bcNorm(party.name);
      lines.forEach(function(l){
        if(!postedIds.has(l.entry_id)) return;
        var en=entries.find(function(e){return e.id===l.entry_id;});
        if(bcNorm(l.description||"").indexOf(n)>=0 || (en&&bcNorm(en.description||"").indexOf(n)>=0)){
          dr+=(+l.debit||0); cr+=(+l.credit||0);
        }
      });
    }
    var bal = party.kind==="customer" ? (dr-cr) : (cr-dr);
    return {dr:dr,cr:cr,bal:bal};
  }catch(e){ return {dr:0,cr:0,bal:0}; }
}
function bcOverdueRows(name){
  try{
    if(typeof salesInstallmentBaseRows!=="function") return [];
    var rows = salesInstallmentBaseRows().filter(function(r){return r.status==="متأخر" && r.remaining>0.004;});
    if(name){
      var party = bcFindParty(name);
      var target = party?party.name:name;
      var n = bcNorm(target);
      rows = rows.filter(function(r){return bcNorm(r.customer||"").indexOf(n)>=0;});
    }
    return rows;
  }catch(e){ return []; }
}
function bcChequesRows(name){
  try{
    var today=new Date().toISOString().slice(0,10);
    var week=new Date(Date.now()+7*86400000).toISOString().slice(0,10);
    var rows=(state.treasuryEntries||[]).filter(function(e){
      if(e.method!=="bank"||e.direction!=="in") return false;
      if(["returned","collected"].indexOf(e.status)>=0) return false;
      return true;
    });
    if(name){
      var party=bcFindParty(name);
      var target=party?party.name:name;
      var n=bcNorm(target);
      rows = rows.filter(function(e){return bcNorm(e.customer||"").indexOf(n)>=0;});
    } else {
      rows = rows.filter(function(e){var d=String(e.dueDate||"").slice(0,10); return d>=today && d<=week;});
    }
    return rows.sort(function(a,b){return String(a.dueDate||"").localeCompare(String(b.dueDate||""));});
  }catch(e){ return []; }
}
function bcSalesRows(name, from, to){
  try{
    var rows=(state.saleOrders||[]).filter(function(o){
      var d=String(o.date||"").slice(0,10);
      return d>=from && d<=to;
    });
    if(name){
      var party=bcFindParty(name);
      var target=party?party.name:name;
      var n=bcNorm(target);
      rows = rows.filter(function(o){return bcNorm(o.customer||"").indexOf(n)>=0;});
    }
    return rows.map(function(o){return {date:o.date,orderNo:o.orderNo,customer:o.customer,net:+o.totalValue||+o.net||0,weight:+o.totalWeight||0};}).sort(function(a,b){return String(b.date).localeCompare(String(a.date));});
  }catch(e){ return []; }
}

/* r13: شاشات «سلفة مباشرة (مدير)» و«طلب سلفة» بتتفتح من القائمة من غير ما تكون بيانات الموارد البشرية اتحمّلت،
   فأنواع السلف كانت بتظهر فاضية لحد ما تفتح «أرقام السلف». دلوقتي الشاشة بتحمّل البيانات بنفسها الأول. */
async function hrEnsureLoaded(){
  try{
    if(hrSynced) return true;
    if(window.__hrEnsP) return await window.__hrEnsP;
    window.__hrEnsP=(async()=>{
      let n=0; while(hrLoading&&n<60){ await new Promise(r=>setTimeout(r,250)); n++; }
      if(hrSynced) return true;
      hrLoading=true;
      try{ return await igSyncLoad("hr"); }finally{ hrLoading=false; }
    })();
    try{ return await window.__hrEnsP; }finally{ window.__hrEnsP=null; }
  }catch(e){ console.warn("hrEnsureLoaded",e); return false; }
}
(function(){
  const wrap=(name)=>{ const orig=window[name]; if(typeof orig!=="function"||orig.__hrEns) return;
    const w=async function(...a){ if(!hrSynced){ try{ toast("بيحمّل بيانات السلف..."); }catch(_){ } await hrEnsureLoaded(); } return orig.apply(this,a); };
    w.__hrEns=true; window[name]=w; };
  wrap("hrAdvForm"); wrap("hrAdvRequestForm");
})();


/* ==========================================================
   pa1: كشف الرواتب للطباعة و PDF — شكل احترافي (لوجو واسم الشركة، الفترة، الحالة، كروت الإجماليات،
   الأساسي وكل بدل في عمود، صف إجمالي، الصافي بالحروف، توقيعات، A4 عرضي).
   الأعمدة الاختيارية اللي كلها أصفار (متغيّر/إضافي/مكافآت/تأمينات/ضريبة/سلف/غياب/جزاءات/أخرى) مش بتظهر في المطبوع.
========================================================== */
(function(){
  if(window.igHrPayPrintDoc) return;
  const MON=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
  const esc=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const M=v=>{ const x=Math.round((+v||0)*100)/100; return x.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}); };
  const dmy=d=>{ const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(d||"")); return m?m[3]+"/"+m[2]+"/"+m[1]:""; };
  const nz=v=>Math.abs(+v||0)>=0.005;
  function logoSrc(){ try{ if(typeof window.coLogoCur==="function"){ const a=window.coLogoCur(); if(a) return a; } }catch(_){ } try{ const im=document.querySelector("aside .brand img")||document.getElementById("igSidebarLogo"); if(im&&im.src) return im.src; }catch(_){ } return ""; }
  function coName(){ let n=""; try{ n=typeof glCurrentCompanyName==="function"?glCurrentCompanyName():""; }catch(_){ } if(!n){ try{ n=window.coBrandName&&window.coBrandName()||""; }catch(_){ } } return n||""; }
  let FONT=null;
  function fontCss(){ if(FONT!==null) return FONT; const out=[]; try{ Array.prototype.forEach.call(document.styleSheets,sh=>{ let rs; try{ rs=sh.cssRules; }catch(_){ return; } if(!rs) return; Array.prototype.forEach.call(rs,r=>{ if(r.type===5&&/CairoEmb/.test(r.cssText.slice(0,160))) out.push(r.cssText); }); }); }catch(_){ } FONT=out.join("\n"); return FONT; }
  function stOf(run){ const s=run.status; return s==="draft"?{t:"مسودة غير معتمدة",c:"dr"}:s==="approved"?{t:"معتمد",c:"ok"}:s==="posted"?{t:"مرحّل بقيد "+(run.entryNo||""),c:"ok"}:{t:"كشف قديم",c:"lg"}; }
  function model(run){
    const rows=(run.rows||[]).slice(), T=hrPayTotals(rows);
    const fc=hrPayFixCols(rows), ft=hrPayFixTot(rows,fc);
    const oth=r=>Math.round(((+r.fixDed||0)+(+r.varDed||0))*100)/100;
    const optE=[["varEarn","بنود متغيّرة"],["ot","وقت إضافي"],["rewards","مكافآت"]].filter(x=>nz(T[x[0]]));
    const optD=[["insEmp","تأمينات"],["tax","ضريبة كسب العمل"],["adv","أقساط سلف"],["absDed","خصم غياب"],["pens","جزاءات"],["oth","استقطاعات أخرى"]].filter(x=>x[0]==="oth"?nz(T.fixDed+T.varDed):nz(T[x[0]]));
    const val=(r,k)=>k==="oth"?oth(r):(+r[k]||0);
    const tval=k=>k==="oth"?(T.fixDed+T.varDed):T[k];
    const ms=/^(\d{4})-(\d{2})/.exec(run.month||run.rangeStart||""), monTxt=ms?(MON[+ms[2]-1]||"")+" "+ms[1]:String(run.month||"");
    const st=stOf(run), now=new Date(), p2=n=>String(n).padStart(2,"0");
    const printed=p2(now.getDate())+"/"+p2(now.getMonth()+1)+"/"+now.getFullYear()+" "+p2(now.getHours()%12||12)+":"+p2(now.getMinutes())+" "+(now.getHours()<12?"ص":"م");
    let by=""; try{ by=((typeof curU==="function"&&curU())||{}).name||""; }catch(_){ }
    const per=(run.periodName?"فترة "+run.periodName+" — ":"")+(run.rangeStart?"من "+dmy(run.rangeStart)+" إلى "+dmy(run.rangeEnd):"");
    let words=""; try{ words=typeof invArabicWords==="function"?invArabicWords(Math.max(0,+T.net||0)):""; }catch(_){ }
    if(words&&!/لا غير/.test(words)) words="فقط "+words+" لا غير";
    const cur=(typeof state!=="undefined"&&state.settings&&state.settings.currency)||"ج.م";
    return {rows,T,fc,ft,optE,optD,val,tval,monTxt,st,printed,by,per,words,cur,title:"كشف رواتب شهر "+monTxt,co:coName(),lg:logoSrc(),emp:id=>(typeof hrEmp==="function"&&hrEmp(id))||{}};
  }
  function printHtml(run,D){
    const nE=D.fc.length+D.optE.length+1, nD=D.optD.length+1;
    const css=fontCss()+"\n"+
    "@page{size:A4 landscape;margin:8mm 8mm 10mm}"+
    "*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}"+
    "body{margin:0;font-family:CairoEmb,Cairo,'Readex Pro',Tahoma,Arial,sans-serif;color:#0f172a;background:#eef1f5;direction:rtl}"+
    ".pg{position:relative;background:#fff;max-width:297mm;margin:12px auto;padding:8mm;box-shadow:0 2px 14px rgba(15,42,82,.12)}"+
    ".wm{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:0}.wm span{transform:rotate(-24deg);font-size:92px;font-weight:900;color:rgba(185,28,28,.06);white-space:nowrap}"+
    ".hd{position:relative;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:14px;background:#0f2a52;border-bottom:3px solid #d4a017;border-radius:10px;padding:10px 16px;color:#fff}"+
    ".hd .r{display:flex;align-items:center;gap:12px}.lg{width:18mm;height:18mm;border-radius:50%;background:#fff;border:2px solid #d4a017;display:flex;align-items:center;justify-content:center;overflow:hidden;flex:none}.lg img{max-width:86%;max-height:86%;object-fit:contain}"+
    ".hd .co{color:#cbd5e1;font-size:11px;font-weight:800}.hd h1{margin:1px 0 0;color:#f5c453;font-size:21px;font-weight:900;line-height:1.35}.hd .en{color:#94a3b8;font-size:8.5px;letter-spacing:2.6px;font-weight:700}"+
    ".hd .l{text-align:left;font-size:10px;color:#cbd5e1;line-height:1.75}.hd .l b{color:#fff;font-weight:800}"+
    ".st{display:inline-block;padding:2px 12px;border-radius:999px;font-size:11px;font-weight:900;margin-bottom:3px}.st.dr{background:#fee2e2;color:#991b1b;border:1px solid #fca5a5}.st.ok{background:#dcfce7;color:#166534;border:1px solid #86efac}.st.lg{background:#f1f5f9;color:#334155;border:1px solid #cbd5e1}"+
    ".ch{position:relative;z-index:1;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:8px 0 6px}.ch span{background:#fff8e1;border:1px solid #f1d48a;color:#7a5800;border-radius:999px;padding:2px 12px;font-size:10.5px;font-weight:800}"+
    ".kp{position:relative;z-index:1;display:grid;grid-template-columns:repeat("+(D.T.insCo>0?5:4)+",1fr);gap:7px;margin:4px 0 9px}"+
    ".kp div{border:1px solid #e3e8ef;border-top:3px solid var(--a);border-radius:8px;padding:6px 10px;background:#fff}.kp .m{background:#0f2a52;border-color:#0f2a52;border-top-color:#f0c14b}"+
    ".kp i{display:block;font-style:normal;font-size:9.5px;font-weight:800;color:#64748b}.kp b{display:block;font-size:14px;font-weight:900;margin-top:1px;direction:ltr;text-align:right;color:var(--a)}.kp .m i{color:#cbd5e1}.kp .m b{color:#f5c453;font-size:16px}"+
    "table{position:relative;z-index:1;width:100%;border-collapse:collapse;font-size:"+(D.fc.length+D.optE.length+D.optD.length>9?"9":"10")+"px}thead{display:table-header-group}tfoot{display:table-row-group}tr{page-break-inside:avoid;break-inside:avoid}"+
    "th{background:#0f2a52;color:#fff;font-weight:900;padding:5px 4px;border:1px solid #0f2a52;line-height:1.35}th.g{font-size:10.5px;letter-spacing:.3px}th.ge{background:#14532d;border-color:#14532d}th.gd{background:#7f1d1d;border-color:#7f1d1d}"+
    "tr.sh th{background:#e8edf5;color:#0f2a52;border-color:#c9d3e1;font-size:.95em}tr.sh th.te{background:#dcfce7;color:#14532d}tr.sh th.td{background:#fee2e2;color:#7f1d1d}"+
    "th.nt{background:#d4a017;color:#2b1d02;border-color:#b8890f}th.sg{background:#334155;border-color:#334155}"+
    "td{border:1px solid #dde3ec;padding:6px 4px;text-align:center;font-weight:700;white-space:nowrap}td.n{direction:ltr;font-weight:800;font-variant-numeric:tabular-nums}td.z{color:#b6c0cc}"+
    "td.nm{text-align:right;font-weight:900;color:#0a1a35;white-space:normal;min-width:34mm}td.no,td.cd{color:#64748b}td.te{background:#f0fdf4;color:#14532d;font-weight:900}td.td{background:#fef2f2;color:#7f1d1d;font-weight:900}"+
    "td.nt{background:#fff8dc;color:#5c3d00;font-weight:900;font-size:1.1em}td.sg{min-width:26mm}tbody tr:nth-child(even) td{background-color:#fafbfd}tbody tr:nth-child(even) td.te{background:#e9fbef}tbody tr:nth-child(even) td.td{background:#fdeaea}tbody tr:nth-child(even) td.nt{background:#fff3c4}"+
    "tr.tt td{background:#0f2a52!important;color:#fff;font-weight:900;border-color:#0f2a52;font-size:1.05em}tr.tt td.nt{background:#d4a017!important;color:#2b1d02}tr.tt td.lbl{color:#f5c453;text-align:right}"+
    ".wd{position:relative;z-index:1;margin-top:8px;border:1px solid #f1d48a;background:#fffbea;border-radius:8px;padding:6px 12px;font-size:11px;font-weight:800;color:#5c3d00}.wd b{color:#0f2a52}"+
    ".nt2{position:relative;z-index:1;margin-top:6px;font-size:8.5px;color:#64748b;font-weight:600;line-height:1.6}"+
    ".sgs{position:relative;z-index:1;display:grid;grid-template-columns:repeat(4,1fr);gap:22px;margin-top:22px;text-align:center;font-size:11px;font-weight:900;color:#0f2a52;page-break-inside:avoid;break-inside:avoid}.sgs div b{display:block;margin-bottom:26px}.sgs div span{display:block;border-top:1.5px dotted #0f2a52;padding-top:4px;font-size:9px;font-weight:700;color:#64748b}"+
    ".ft{position:relative;z-index:1;margin-top:12px;display:flex;justify-content:space-between;gap:10px;font-size:8.5px;color:#94a3b8;border-top:1px dashed #e3e8ef;padding-top:5px}"+
    "@media print{body{background:#fff}.pg{margin:0;max-width:none;padding:0;box-shadow:none}tbody td{padding-top:4px;padding-bottom:4px}.ft{break-before:avoid;page-break-before:avoid}}";
    const head1='<tr><th rowspan="2">م</th><th rowspan="2">الكود</th><th rowspan="2">اسم الموظف</th><th rowspan="2">أيام العمل</th>'+
      '<th class="g ge" colspan="'+nE+'">الاستحقاقات</th><th class="g gd" colspan="'+nD+'">الاستقطاعات</th>'+
      '<th class="nt" rowspan="2">صافي المرتب</th><th class="sg" rowspan="2">توقيع المستلم</th></tr>';
    const head2='<tr class="sh">'+D.fc.map(k=>"<th>"+esc(k)+"</th>").join("")+D.optE.map(x=>"<th>"+x[1]+"</th>").join("")+'<th class="te">إجمالي الاستحقاقات</th>'+
      D.optD.map(x=>"<th>"+x[1]+"</th>").join("")+'<th class="td">إجمالي الاستقطاعات</th></tr>';
    const cell=(v,cls)=>'<td class="n'+(cls?" "+cls:"")+(nz(v)?"":" z")+'">'+M(v)+"</td>";
    const body=D.rows.map((r,i)=>{ const e=D.emp(r.empId), fm=hrPayFixMap(r);
      return "<tr><td class=\"no\">"+(i+1)+"</td><td class=\"cd\">"+esc(e.code||"")+"</td><td class=\"nm\">"+esc(r.name||e.name||"")+"</td><td>"+(r.days!=null?'<span dir="ltr">'+esc(r.days+" / "+r.pdays)+"</span>":"—")+"</td>"+
        D.fc.map(k=>cell(fm[k]||0)).join("")+D.optE.map(x=>cell(D.val(r,x[0]))).join("")+cell(r.gross,"te")+
        D.optD.map(x=>cell(D.val(r,x[0]))).join("")+cell(r.ded,"td")+cell(r.net,"nt")+'<td class="sg"></td></tr>'; }).join("");
    const tcell=(v,cls)=>'<td class="n'+(cls?" "+cls:"")+'">'+M(v)+"</td>";
    const foot='<tr class="tt"><td class="lbl" colspan="4">الإجمالي ('+D.rows.length+' موظف)</td>'+D.fc.map(k=>tcell(D.ft[k])).join("")+D.optE.map(x=>tcell(D.tval(x[0]))).join("")+tcell(D.T.gross)+
      D.optD.map(x=>tcell(D.tval(x[0]))).join("")+tcell(D.T.ded)+tcell(D.T.net,"nt")+"<td></td></tr>";
    const kp=[["عدد الموظفين",String(D.rows.length),"#334155"],["إجمالي الاستحقاقات",M(D.T.gross),"#15803d"],["إجمالي الاستقطاعات",M(D.T.ded),"#b91c1c"]];
    if(D.T.insCo>0) kp.push(["حصة الشركة في التأمينات",M(D.T.insCo),"#1e40af"]);
    const kps=kp.map(k=>'<div style="--a:'+k[2]+'"><i>'+esc(k[0])+"</i><b>"+esc(k[1])+"</b></div>").join("")+'<div class="m" style="--a:#f5c453"><i>صافي الرواتب المستحق</i><b>'+M(D.T.net)+" "+esc(D.cur)+"</b></div>";
    const hidden=[["varEarn","بنود متغيّرة"],["ot","وقت إضافي"],["rewards","مكافآت"],["insEmp","تأمينات"],["tax","ضريبة"],["adv","أقساط سلف"],["absDed","غياب"],["pens","جزاءات"]].filter(x=>!nz(D.T[x[0]])).map(x=>x[1]);
    return '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>'+esc(D.title)+"</title><style>"+css+"</style></head><body><div class=\"pg\">"+
      (run.status==="draft"?'<div class="wm"><span>مسودة غير معتمدة</span></div>':"")+
      '<div class="hd"><div class="r">'+(D.lg?'<div class="lg"><img src="'+esc(D.lg)+'" alt=""></div>':"")+'<div><div class="co">'+esc(D.co)+" — شؤون الموظفين</div><h1>"+esc(D.title)+'</h1><div class="en">MONTHLY PAYROLL SHEET</div></div></div>'+
      '<div class="l"><span class="st '+D.st.c+'">'+esc(D.st.t)+"</span><br>تاريخ الطباعة: <b>"+esc(D.printed)+"</b>"+(D.by?"<br>طُبع بواسطة: <b>"+esc(D.by)+"</b>":"")+"</div></div>"+
      '<div class="ch">'+(D.per?"<span>"+esc(D.per)+"</span>":"")+"<span>عدد الموظفين: "+D.rows.length+"</span><span>العملة: "+esc(D.cur)+"</span>"+(run._live?"<span>من الحساب الحالي</span>":"")+"</div>"+
      '<div class="kp">'+kps+"</div>"+
      "<table><thead>"+head1+head2+"</thead><tbody>"+body+"</tbody><tfoot>"+foot+"</tfoot></table>"+
      (D.words?'<div class="wd">صافي الرواتب بالحروف: <b>'+esc(D.words)+"</b></div>":"")+
      (hidden.length?'<div class="nt2">أعمدة مش ظاهرة لأن قيمتها صفر لكل الموظفين: '+esc(hidden.join("، "))+".</div>":"")+
      '<div class="sgs"><div><b>أعدّه</b><span>الاسم والتوقيع</span></div><div><b>راجعه</b><span>الاسم والتوقيع</span></div><div><b>المدير المالي</b><span>الاسم والتوقيع</span></div><div><b>المدير العام</b><span>الاسم والتوقيع</span></div></div>'+
      '<div class="ft"><span>'+esc(D.co)+"</span><span>"+esc(D.title)+" — "+esc(D.st.t)+"</span><span>رقم التحقق: "+esc(run.hash||"")+"</span></div>"+
      "</div></body></html>";
  }
  function flatHtml(run,D){
    const head="<tr><th>م</th><th>الكود</th><th data-pdf-al=\"r\">اسم الموظف</th><th>أيام</th>"+D.fc.map(k=>"<th>"+esc(k)+"</th>").join("")+D.optE.map(x=>"<th>"+x[1]+"</th>").join("")+"<th>إجمالي الاستحقاقات</th>"+
      D.optD.map(x=>"<th>"+x[1]+"</th>").join("")+"<th>إجمالي الاستقطاعات</th><th>صافي المرتب</th><th>توقيع المستلم</th></tr>";
    const body=D.rows.map((r,i)=>{ const e=D.emp(r.empId), fm=hrPayFixMap(r);
      return "<tr><td>"+(i+1)+"</td><td>"+esc(e.code||"")+"</td><td>"+esc(r.name||e.name||"")+"</td><td>"+(r.days!=null?esc(r.days+"/"+r.pdays):"")+"</td>"+D.fc.map(k=>"<td>"+M(fm[k]||0)+"</td>").join("")+
        D.optE.map(x=>"<td>"+M(D.val(r,x[0]))+"</td>").join("")+'<td class="g">'+M(r.gross)+"</td>"+D.optD.map(x=>"<td>"+M(D.val(r,x[0]))+"</td>").join("")+'<td class="r">'+M(r.ded)+'</td><td class="b">'+M(r.net)+"</td><td></td></tr>"; }).join("");
    const foot='<tr><td colspan="4">الإجمالي</td>'+D.fc.map(k=>"<td>"+M(D.ft[k])+"</td>").join("")+D.optE.map(x=>"<td>"+M(D.tval(x[0]))+"</td>").join("")+"<td>"+M(D.T.gross)+"</td>"+
      D.optD.map(x=>"<td>"+M(D.tval(x[0]))+"</td>").join("")+"<td>"+M(D.T.ded)+"</td><td>"+M(D.T.net)+"</td><td></td></tr>";
    const kp=(l,v,c,red)=>'<div class="kpi" style="border-right:3px solid '+c+'"'+(red?" data-pdf-red":"")+'><span class="lbl">'+esc(l)+'</span><span class="val">'+esc(v)+"</span></div>";
    const kps='<div class="kpis">'+kp("صافي الرواتب",M(D.T.net),"#0f2a52")+kp("إجمالي الاستحقاقات",M(D.T.gross),"#15803d")+kp("إجمالي الاستقطاعات",M(D.T.ded),"#b91c1c",true)+kp("عدد الموظفين",String(D.rows.length),"#334155")+(D.T.insCo>0?kp("حصة الشركة تأمينات",M(D.T.insCo),"#1e40af"):"")+"</div>";
    const info=[D.per,"الحالة: "+D.st.t+(run._live?" — من الحساب الحالي":""),D.words?"الصافي بالحروف: "+D.words:""].filter(Boolean).join("  |  ");
    const css=fontCss()+"\nbody{font-family:CairoEmb,Cairo,Tahoma,Arial;direction:rtl;margin:0;padding:10px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #cbd5e1;padding:3px;font-size:12px}td.g{color:#15803d;font-weight:800}td.r{color:#b91c1c;font-weight:800}td.b{font-weight:900}tfoot td{font-weight:900;background:#eef2f7}.kpis{display:flex;gap:6px}.kpi{padding:4px 8px;background:#fff}";
    return '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>'+esc(D.title)+"</title><style>"+css+"</style></head>"+
      '<body data-cell-wrap="1" data-report-title="'+esc(D.title)+'" data-report-info="'+esc(info)+'" data-signs="أعدّه|راجعه|المدير المالي|المدير العام" data-report-currency="'+esc(D.cur)+'"><div data-share-page="1">'+kps+
      "<table><thead>"+head+"</thead><tbody>"+body+"</tbody><tfoot>"+foot+"</tfoot></table></div></body></html>";
  }
  window.igHrPayPrintDoc=function(run){
    const D=model(run), html=printHtml(run,D), flat=flatHtml(run,D);
    const base="رواتب-"+String(run.periodName||run.month||"").replace(/[\s\/]+/g,"-");
    const pdf=typeof igHtmlStringToVectorPdf==="function"?function(){ return igHtmlStringToVectorPdf(flat); }:undefined;
    if(typeof openReportPreview==="function") openReportPreview(html,D.title,base,pdf);
    else if(typeof igPreviewPdf==="function") igPreviewPdf(html,{filename:base+".pdf",info:D.title});
  };
  window.__igHrPayDocs={model:model,printHtml:printHtml,flatHtml:flatHtml};
})();
