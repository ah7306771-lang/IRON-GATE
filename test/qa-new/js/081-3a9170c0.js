(function(){if(window.__faDepUn)return;window.__faDepUn=1;
const TAB="depreciationReverse";
const DS={date:"",rdate:"",why:"",o1:"",o2:"",c1:"",c2:"",a1:"",a2:"",a1M:false,a2M:false,mode:"preview",last:null,done:null};
const esc=v=>faEsc(v);
const money=n=>(+n||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
const cmpNo=(a,b)=>String(a).localeCompare(String(b),"en",{numeric:true});
const lineRun=l=>l.run_id||l.depreciation_run_id||l.dep_run_id;
const lineAmt=l=>{for(const k of["depreciation_amount","amount","depr_amount","depreciation","line_amount"])if(l[k]!=null&&!isNaN(+l[k]))return+l[k];return 0};
const runEnd=r=>String(r.period_to||r.period_end||"").slice(0,10);
const postedRuns=()=>(faData.runs||[]).filter(r=>r.status==="posted");
const allList=list=>(list||[]).slice().sort((a,b)=>cmpNo(a.code,b.code));
function leafList(list){const kids=new Set((list||[]).map(x=>x.parentId).filter(Boolean));return(list||[]).filter(x=>!kids.has(x.id)).sort((a,b)=>cmpNo(a.code,b.code))}
const nameOf=(list,code)=>{const x=(list||[]).find(y=>String(y.code)===String(code));return x?x.name:""};
function lastEnd(){let m="";postedRuns().forEach(r=>{const e=runEnd(r);if(e>m)m=e});return m}
function inOrgCat(a){if(!a)return false;
if(DS.o1&&cmpNo(a.org||"",DS.o1)<0)return false;
if(DS.o2&&cmpNo(a.org||"",DS.o2)>0)return false;
if(DS.c1&&cmpNo(a.categoryCode||"",DS.c1)<0)return false;
if(DS.c2&&cmpNo(a.categoryCode||"",DS.c2)>0)return false;
return true}
function inScope(a){if(!inOrgCat(a))return false;
if(DS.a1M&&DS.a1&&cmpNo(a.no,DS.a1)<0)return false;
if(DS.a2M&&DS.a2&&cmpNo(a.no,DS.a2)>0)return false;
return true}
function scopeAssets(){const pr=new Set(postedRuns().map(r=>r.id)),ids=new Set();
(faData.lines||[]).forEach(l=>{if(pr.has(lineRun(l)))ids.add(l.asset_id)});
return(faData.assets||[]).filter(a=>ids.has(a.id)&&inOrgCat(a)).sort((a,b)=>cmpNo(a.no,b.no))}
function astName(no){const a=(faData.assets||[]).find(x=>String(x.no)===String(no));return a?(a.name||""):""}
function astOpts(L){return L.map(x=>`<option value="${esc(x.no)}">${esc(x.name||"")}</option>`).join("")}
function autoAssets(){const L=scopeAssets();
if(!DS.a1M)DS.a1=L.length?String(L[0].no):"";
if(!DS.a2M)DS.a2=L.length?String(L[L.length-1].no):"";
const h=document.getElementById("faUnFilterHost");
if(!h)return;
["a1","a2"].forEach(k=>{const i=h.querySelector('input[oninput*="\''+k+'\'"]'),d=document.getElementById("fud_"+k);
if(i&&document.activeElement!==i)i.value=DS[k]||"";
if(d)d.value=DS[k]?(astName(DS[k])||"أصل غير موجود"):""});
const dl=document.getElementById("ful_ast");if(dl)dl.innerHTML=astOpts(L)}
function ensureDefaults(){const orgs=allList(faData.orgs),cats=leafList(faData.categories);
if(!DS.o1&&orgs.length)DS.o1=String(orgs[0].code||"");
if(!DS.o2&&orgs.length)DS.o2=String(orgs[orgs.length-1].code||"");
if(!DS.c1&&cats.length)DS.c1=String(cats[0].code||"");
if(!DS.c2&&cats.length)DS.c2=String(cats[cats.length-1].code||"");
if(!DS.date)DS.date=lastEnd()||faToday();
if(!DS.rdate)DS.rdate=faToday();
autoAssets()}
function codeRow(label,k,list,dl){const nm=DS[k]?nameOf(list,DS[k])||"كود غير موجود":"";
return`<div class="fdr"><label>${label}</label><input class="fdi" list="${dl}" value="${esc(DS[k])}" oninput="faUnCode('${k}',this)" autocomplete="off"><button type="button" class="fdb" onclick="faUnPick('${k}')">…</button><input class="fdd" id="fud_${k}" readonly tabindex="-1" value="${esc(nm)}"></div>`}
function assetRow(label,k){const nm=DS[k]?(astName(DS[k])||"أصل غير موجود"):"";
return`<div class="fdr"><label>${label}</label><input class="fdi" list="ful_ast" value="${esc(DS[k])}" oninput="faUnCode('${k}',this)" autocomplete="off"><button type="button" class="fdb" onclick="faUnPick('${k}')">…</button><input class="fdd" id="fud_${k}" readonly tabindex="-1" value="${esc(nm)}"></div>`}
function filterHtml(){
const dl=(id,list,all)=>`<datalist id="${id}">${(all?allList(list):leafList(list)).map(x=>`<option value="${esc(x.code)}">${esc(x.name)}</option>`).join("")}</datalist>`;
return`<style>
.fdun{background:linear-gradient(135deg,#fffbea 0%,#fff 50%,#fef3c7 100%);border:2px solid #d4a017;border-radius:14px;padding:26px 22px 22px;font-family:Cairo,CairoEmb,Segoe\\ UI,"Tahoma",Arial,sans-serif;color:#0a1a35;direction:rtl;box-shadow:0 4px 18px rgba(212,160,23,.15)}
.fdun::before{content:"↩️ شاشة إلغاء ترحيل الإهلاك";display:block;font-weight:900;font-size:15px;color:#92400e;padding:0 0 14px;margin-bottom:16px;border-bottom:2px dashed #d4a017;text-align:center;letter-spacing:.3px}
.fdun .fdr{display:flex;align-items:center;gap:8px;margin-bottom:11px}
.fdun .fdr label{width:130px;flex:none;font-weight:800;font-size:13px;color:#0a1a35}
.fdun .fdi{width:160px;flex:none;height:34px;border:1.5px solid #d4a017;background:#fff;padding:0 10px;font-size:13px;box-sizing:border-box;border-radius:8px;font-family:inherit;color:#0a1a35;font-weight:700;transition:all .15s}
.fdun .fdi.wide{flex:1;width:auto;min-width:160px}
.fdun .fdi:focus{background:#fffbea;outline:none;border-color:#92400e;box-shadow:0 0 0 3px rgba(212,160,23,.2)}
.fdun .fdb{width:34px;height:34px;flex:none;border:1.5px solid #d4a017;background:linear-gradient(135deg,#fef3c7,#fde68a);cursor:pointer;font-weight:900;padding:0;border-radius:8px;color:#92400e;font-size:14px;transition:all .15s}
.fdun .fdb:hover{background:linear-gradient(135deg,#fde68a,#fcd34d);transform:scale(1.05)}
.fdun .fdd{flex:1;min-width:80px;height:34px;border:1.5px solid #e7d3a1;background:#f8fafc;padding:0 10px;font-size:13px;box-sizing:border-box;border-radius:8px;font-family:inherit;color:#334155;font-weight:600}
.fdun .fdopts{display:flex;gap:28px;align-items:center;flex-wrap:wrap;margin:18px 0 12px;font-weight:800;font-size:13px;color:#0a1a35}
.fdun .fdopts label{display:inline-flex;align-items:center;gap:7px;cursor:pointer;padding:8px 14px;background:#fff;border:1.5px solid #e7d3a1;border-radius:9px;transition:all .15s}
.fdun .fdopts label:hover{border-color:#d4a017;background:#fffbea}
.fdun .fdopts input[type="radio"]{accent-color:#d4a017;width:16px;height:16px;cursor:pointer}
.fdun .fdsep{display:flex;align-items:center;gap:10px;margin:18px 0 10px;color:#92400e;font-weight:900;font-size:13px}
.fdun .fdsep::before,.fdun .fdsep::after{content:"";flex:1;height:2px;background:linear-gradient(90deg,transparent,#d4a017,transparent)}
.fdun .fdbtns{display:flex;gap:14px;margin-top:22px;padding-top:16px;border-top:2px dashed #d4a017}
.fdun .fdbtn{flex:1;height:42px;border:0;border-radius:10px;background:linear-gradient(135deg,#d4a017,#f59e0b);color:#fff;font-weight:900;font-size:14px;cursor:pointer;font-family:inherit;box-shadow:0 3px 10px rgba(212,160,23,.3);transition:all .15s;letter-spacing:.3px}
.fdun .fdbtn:hover{background:linear-gradient(135deg,#b8890f,#d97706);transform:translateY(-1px);box-shadow:0 5px 14px rgba(212,160,23,.4)}
.fdun .fdbtn.ghost{background:linear-gradient(135deg,#f3f4f6,#e5e7eb);color:#475569;box-shadow:0 2px 6px rgba(0,0,0,.08)}
.fdun .fdbtn.ghost:hover{background:linear-gradient(135deg,#e5e7eb,#d1d5db)}
.fdun .fdbtn:disabled{opacity:.55;cursor:not-allowed;transform:none}
.fdun .fdnote{font-size:11.5px;color:#92400e;margin:-6px 0 11px 138px;padding:6px 10px;background:#fef9c3;border-right:3px solid #d4a017;border-radius:0 6px 6px 0;font-weight:700}
@media(max-width:700px){.fdun{padding:18px 14px}.fdun .fdr{flex-wrap:wrap}.fdun .fdr label{width:100%}.fdun .fdi{width:100%}.fdun .fdd{flex-basis:100%}.fdun .fdbtns{flex-direction:column;gap:10px}.fdun .fdnote{margin:-6px 0 11px 0}}
</style>
<div class="fdun">
<div class="fdr"><label>📅 التاريخ المطلوب</label><input class="fdi" type="date" value="${esc(DS.date)}" onchange="faUnSet('date',this.value)"></div>
<div class="fdnote">هيتم إلغاء ترحيل كل تشغيلات الإهلاك المُرحَّلة اللي بتنتهي في هذا التاريخ أو بعده (الأحدث أولاً).</div>
<div class="fdsep">🏛 الهيكل الإداري</div>
${codeRow("من هيكل اداري","o1",faData.orgs,"ful_org")}
${codeRow("الى هيكل اداري","o2",faData.orgs,"ful_org")}
<div class="fdsep">📦 نوع الأصل</div>
${codeRow("من نوع أصل","c1",faData.categories,"ful_cat")}
${codeRow("الى نوع أصل","c2",faData.categories,"ful_cat")}
<div class="fdsep">🧾 الأصل</div>
${assetRow("من أصل","a1")}
${assetRow("الى أصل","a2")}
${dl("ful_org",faData.orgs,true)}${dl("ful_cat",faData.categories)}<datalist id="ful_ast">${astOpts(scopeAssets())}</datalist>
<div class="fdsep">⚙️ خيارات التنفيذ</div>
<div class="fdopts">
<label><input type="radio" name="faUnMode" value="preview"${DS.mode==="preview"?" checked":""} onchange="faUnSet('mode','preview')"> 👁 معاينة فقط</label>
<label><input type="radio" name="faUnMode" value="post"${DS.mode==="post"?" checked":""} onchange="faUnSet('mode','post')"> ↩ معاينة وإلغاء ترحيل</label>
</div>
<div class="fdr"><label>📝 سبب الإلغاء</label><input class="fdi wide" type="text" placeholder="إلغاء ترحيل إهلاك" value="${esc(DS.why)}" oninput="faUnSet('why',this.value)" autocomplete="off"></div>
<div class="fdnote">الإلغاء بيمسح قيد الإهلاك الأصلي نفسه (من غير قيد عكسي) ويرجّع مجمع الإهلاك على كارت الأصل، فالقيمة الدفترية ترجع زي ما كانت. لازم تاريخ القيد يكون في فترة مفتوحة، وبعدها تقدر ترحّل الشهر تاني.</div>
<div class="fdbtns"><button type="button" class="fdbtn" onclick="faUnExecute()">✓ تنفيذ</button><button type="button" class="fdbtn ghost" onclick="faSetTab('dashboard')">✕ خروج</button></div>
</div>`}
function compute(){
const am=new Map((faData.assets||[]).map(a=>[a.id,a])),by=new Map;
(faData.lines||[]).forEach(l=>{const k=lineRun(l);if(!by.has(k))by.set(k,[]);by.get(k).push(l)});
const runs=[],ids=new Set;let total=0,partial=0;
postedRuns().filter(r=>runEnd(r)>=DS.date).sort((a,b)=>runEnd(b).localeCompare(runEnd(a))||String(b.period_from).localeCompare(String(a.period_from))).forEach(r=>{
const ls=by.get(r.id)||[],ins=ls.filter(l=>inScope(am.get(l.asset_id)));
if(ls.length&&!ins.length)return;
const full=ins.length===ls.length;
const amt=ls.length?ins.reduce((s,l)=>s+lineAmt(l),0):(+r.total_amount||0);
if(!full)partial++;
total+=amt;ins.forEach(l=>ids.add(l.asset_id));
runs.push({r:r,full:full,cnt:ls.length,inCnt:ins.length,amt:amt,lines:ins.map(l=>({l:l,a:am.get(l.asset_id)}))})});
return{runs:runs,assets:ids.size,total:total,partial:partial,date:DS.date}}
function entryNo(id){const en=(typeof glState!=="undefined"&&glState&&glState.entries||[]).find(e=>e.id===id);
if(en&&en.entry_no)return en.entry_no;
return window.__faEntryNoCache&&window.__faEntryNoCache[id]||null}
function resultsHtml(){
if(DS.done){const d=DS.done;
return`<div class="sales-inst-kpis"><div class="sales-inst-kpi"><span>التشغيلات الملغاة</span><b>${d.runs}</b><small>تشغيل</small></div><div class="sales-inst-kpi"><span>الأصول</span><b>${d.assets}</b><small>أصل</small></div><div class="sales-inst-kpi"><span>إجمالي الإهلاك المُلغى</span><b>${money(d.total)}</b></div><div class="sales-inst-kpi"><span>قيود الإهلاك الممسوحة</span><b>${d.runs}</b><small>قيد</small></div></div><div class="card"><div class="body" style="padding:16px;text-align:center;color:#059669;font-weight:800">✓ تم إلغاء ترحيل الإهلاك ومسح قيوده، والقيمة الدفترية رجعت على الأصول${d.failed?`<div style="color:#b91c1c;margin-top:8px">⚠ توقف التنفيذ عند التشغيل ${esc(d.failed)} — راجع الرسالة وأعد المحاولة.</div>`:""}</div></div>`}
const L=DS.last;
if(!L)return'<div class="card"><div class="body" style="padding:22px;color:var(--text-dim);text-align:center">اختر الفلتر واضغط «تنفيذ» لعرض تشغيلات الإهلاك المُرحَّلة المطلوب إلغاؤها.</div></div>';
if(!L.runs.length)return'<div class="card"><div class="body" style="padding:18px;text-align:center;color:#059669;font-weight:800">✓ مفيش تشغيلات إهلاك مُرحَّلة بالفلتر المحدد من '+esc(L.date)+" فما بعد.</div></div>";
const head=`<div class="sales-inst-kpis"><div class="sales-inst-kpi"><span>عدد التشغيلات</span><b>${L.runs.length}</b><small>تشغيل</small></div><div class="sales-inst-kpi"><span>عدد الأصول</span><b>${L.assets}</b><small>أصل</small></div><div class="sales-inst-kpi"><span>إجمالي الإهلاك</span><b>${money(L.total)}</b></div><div class="sales-inst-kpi"><span>من تاريخ</span><b style="font-size:15px">${esc(L.date)}</b></div></div>`;
const warn=L.partial?`<div class="card" style="margin-bottom:12px"><div class="body" style="padding:12px 16px;background:#fef2f2;border-right:4px solid #dc2626;color:#991b1b;font-weight:800;font-size:13px">⚠ ${L.partial} تشغيل يشمل أصولاً خارج الفلتر الحالي. الإلغاء بيتم للتشغيل كاملاً، فوسّع الفلتر (الهيكل / النوع / الأصل) ليغطي كل أصول التشغيل قبل الإلغاء.</div></div>`:"";
const rrows=L.runs.map((x,n)=>{const num=entryNo(x.r.gl_entry_id);
return`<tr><td>${n+1}</td><td class="si-num">${esc(x.r.period_from)}</td><td class="si-num">${esc(x.r.period_to)}</td><td style="text-align:center">${num&&window.fmtFaEntryNo?window.fmtFaEntryNo(num):"—"}</td><td class="si-num">${x.inCnt}${x.cnt&&x.cnt!==x.inCnt?" / "+x.cnt:""}</td><td class="si-num" style="font-weight:800;color:#b45309">${money(x.amt)}</td><td style="font-weight:800;color:${x.full?"#059669":"#b91c1c"}">${x.full?"✓ كامل":"⚠ جزئي"}</td></tr>`}).join("");
const rt=`<div class="sales-inst-table-card" style="margin-bottom:14px"><div class="sales-inst-table-head"><h3>تشغيلات الإهلاك المطلوب إلغاؤها</h3><span class="count">${L.runs.length} تشغيل</span></div><div class="sales-inst-table-wrap" style="max-height:40vh"><table class="sales-inst-table" style="min-width:0"><thead><tr><th>م</th><th>من</th><th>إلى</th><th>رقم القيد</th><th>الأصول</th><th>إجمالي الإهلاك</th><th>النطاق</th></tr></thead><tbody>${rrows}</tbody><tfoot><tr><td colspan="5" style="font-weight:800;text-align:left;padding:10px">الإجمالي</td><td class="si-num" style="font-weight:800">${money(L.total)}</td><td></td></tr></tfoot></table></div></div>`;
let n=0;const arows=[];
L.runs.forEach(x=>x.lines.forEach(i=>{const a=i.a||{};n++;
arows.push(`<tr><td>${n}</td><td class="si-order">${esc(a.no||"—")}</td><td style="text-align:right">${esc(a.name||"")}</td><td>${esc(a.org||"")}</td><td>${esc(a.categoryCode||"")}</td><td class="si-num">${esc(x.r.period_from)} ← ${esc(x.r.period_to)}</td><td class="si-num" style="font-weight:800;color:#b45309">${money(lineAmt(i.l))}</td></tr>`)}));
const at=arows.length?`<div class="sales-inst-table-card"><div class="sales-inst-table-head"><h3>الأصول المتأثرة</h3><span class="count">${arows.length} سطر</span></div><div class="sales-inst-table-wrap"><table class="sales-inst-table"><thead><tr><th>م</th><th>رقم الأصل</th><th>اسم الأصل</th><th>الهيكل</th><th>النوع</th><th>الفترة</th><th>إهلاك الفترة</th></tr></thead><tbody>${arows.join("")}</tbody></table></div></div>`:"";
return head+warn+rt+at}
function runsHtml(){
const runs=(faData.runs||[]).slice().sort((a,b)=>String(b.period_to||"").localeCompare(String(a.period_to||""))||String(b.period_from).localeCompare(String(a.period_from)));
const miss=runs.map(r=>r.gl_entry_id).filter(id=>id&&!entryNo(id));
if(miss.length&&!window.__faUnFetching){window.__faUnFetching=1;
(async()=>{try{const r=await sb.from("gl_entries").select("id,entry_no").in("id",miss);
if(!r.error&&r.data){window.__faEntryNoCache=window.__faEntryNoCache||{};r.data.forEach(e=>{window.__faEntryNoCache[e.id]=e.entry_no||"—"})}}catch(_){}
window.__faUnFetching=0;const h=document.getElementById("faUnRunsHost");if(h)h.innerHTML=runsHtml()})()}
const rows=runs.map(r=>{const num=entryNo(r.gl_entry_id),rev=r.status==="reversed";
return`<tr${rev?' style="opacity:.6"':""}><td class="si-num">${esc(r.period_from)}</td><td class="si-num">${esc(r.period_to)}</td><td class="si-num">${money(r.total_amount)}</td><td style="font-weight:800;color:${rev?"#b91c1c":"#059669"}">${esc(FA_RUNST[r.status]||r.status)}</td><td style="text-align:center">${num&&window.fmtFaEntryNo?window.fmtFaEntryNo(num):"—"}</td></tr>`}).join("")||'<tr><td colspan="5" class="sales-inst-empty">لا توجد تشغيلات</td></tr>';
return`<div class="sales-inst-table-card" style="margin-top:16px"><div class="sales-inst-table-head"><h3>تشغيلات الإهلاك</h3><span class="count">${runs.length} تشغيل</span></div><div class="sales-inst-table-wrap" style="max-height:40vh"><table class="sales-inst-table" style="min-width:0"><thead><tr><th>من</th><th>إلى</th><th>الإجمالي</th><th>الحالة</th><th>رقم القيد</th></tr></thead><tbody>${rows}</tbody></table></div></div>`}
function screenHtml(){ensureDefaults();
return`<style>#content .si-num{font-variant-numeric:tabular-nums;direction:ltr}</style><div class="sales-inst-page"><div style="max-width:980px;margin:0 auto 16px"><div id="faUnFilterHost">${filterHtml()}</div></div><div id="faUnHost">${resultsHtml()}</div><div id="faUnRunsHost">${runsHtml()}</div></div>`}
function renderResults(){const h=document.getElementById("faUnHost");if(h)h.innerHTML=resultsHtml()}
window.faUnSet=function(k,v){DS[k]=v;if(DS.done)DS.done=null};
window.faUnCode=function(k,el){DS[k]=el.value.trim();if(DS.done)DS.done=null;
if(k[0]==="a"){DS[k+"M"]=!!DS[k];const d0=document.getElementById("fud_"+k);if(d0)d0.value=DS[k]?(astName(DS[k])||"أصل غير موجود"):"";if(!DS[k])autoAssets();return}
const list=k[0]==="o"?faData.orgs:faData.categories,d=document.getElementById("fud_"+k);
if(d)d.value=DS[k]?nameOf(list,DS[k])||"كود غير موجود":"";
autoAssets()};
window.faUnPick=function(k){const i=document.querySelector("#faUnFilterHost input[oninput*=\"'"+k+"'\"]");if(i){i.focus();try{i.showPicker&&i.showPicker()}catch(e){}}};
async function failMsg(e){const raw=faDbMsg(e);
if(/closed|مغلق|FY_CLOSED|fiscal|period/i.test(raw))return askConfirm("تاريخ قيد الإهلاك في فترة محاسبية مقفولة. افتح الفترة من «السنة المالية» ثم أعد المحاولة.",{title:"🔒 فترة مغلقة",ok:"حسنًا",cancel:"إغلاق"});
return askConfirm("تعذر التنفيذ: "+faRpcMsg(e),{title:"⚠ خطأ",ok:"حسنًا",cancel:"إغلاق",danger:true})}
window.faUnExecute=function(){return faGuard(async function(){
const post=DS.mode==="post";
if(!faCan("reverse"))return toast("لا تملك صلاحية إلغاء الترحيل","err");
if(!DS.date)return toast("حدد التاريخ المطلوب","err");
if(DS.a1&&DS.a2&&cmpNo(DS.a1,DS.a2)>0)return toast("«من أصل» أكبر من «إلى أصل»","err");
const L=compute();DS.last=L;DS.done=null;renderResults();
if(!post)return;
if(!L.runs.length)return toast("مفيش تشغيلات إهلاك مُرحَّلة بالفلتر المحدد","ok");
if(L.partial)return askConfirm("في "+L.partial+" تشغيل يشمل أصولاً خارج الفلتر الحالي، والإلغاء بيتم للتشغيل كاملاً.\nوسّع الفلتر ليغطي كل أصول التشغيل ثم أعد المحاولة.",{title:"⚠ تشغيل جزئي",ok:"حسنًا",cancel:"إغلاق"});
const why=String(DS.why||"").trim()||"إلغاء ترحيل إهلاك";
const ok=await askConfirm("إلغاء ترحيل "+L.runs.length+" تشغيل إهلاك ("+L.assets+" أصل) بإجمالي "+money(L.total)+" من "+L.date+" فما بعد؟\nهيتم مسح قيد الإهلاك الأصلي لكل تشغيل (من غير قيد عكسي) ورجوع القيمة الدفترية للأصول، الأحدث الأول، ولو فشل واحد يتوقف التنفيذ.",{title:"⚠ تأكيد إلغاء ترحيل الإهلاك",ok:"نعم، ألغِ الترحيل",cancel:"رجوع",danger:true});
if(!ok)return;
toast("جارٍ إلغاء الترحيل…","ok");
let done=0,failedAt="",err=null,tot=0;const ids=new Set;
for(const x of L.runs){
try{const r=await sb.rpc("fa_unpost_depreciation_run",{p_run_id:x.r.id,p_reason:why});
if(r.error)throw r.error;
done++;tot+=x.amt;x.lines.forEach(i=>ids.add(i.l.asset_id))}
catch(e){err=e;failedAt=x.r.period_from+" ← "+x.r.period_to;break}}
try{await faRefreshAll()}catch(_){}
if(done){DS.done={runs:done,assets:ids.size,total:tot,failed:failedAt};DS.last=null;DS.mode="preview";DS.date=lastEnd()||DS.date;
toast(failedAt?"تم إلغاء "+done+" تشغيل وتوقف عند خطأ":"✓ تم إلغاء ترحيل الإهلاك — رجع الوضع لمعاينة فقط","ok");
try{faRender()}catch(_){}}
if(err)await failMsg(err)})};
window.FA_ACT=Object.assign(window.FA_ACT||{},{faUnExecute:"reverse"});
const prev=faRender;
faRender=function(){if(faTab!==TAB||typeof faSkelOn!=="undefined"&&faSkelOn)return prev.apply(this,arguments);
try{const b=document.getElementById("faBody");if(!b)return;
const err=faDbError?`<div class="alert danger">تعذر الاتصال ببيانات الأصول: ${esc(faDbError)} <button class="btn sm" onclick="faReloadDb()">إعادة المحاولة</button></div>`:"";
b.innerHTML=err+screenHtml();faApplyPerms()}catch(e){console.error(e)}};
})();
