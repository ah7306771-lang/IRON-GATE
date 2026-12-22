
/* ===== النقل والمركبات + تنبيهات المخزون والجرد =====
   كل البيانات في جدول سيرفر واحد ops_records (kind + data jsonb). مفيش تخزين محلي. الجرد بيسجل الفروقات للمراجعة ولا يعدّل أرصدة المخزون. */
(function(){
"use strict";
var OPS=window.__ops={loaded:false,loading:false,err:"",rows:{veh:[],drv:[],trip:[],vcost:[],minlvl:[],count:[],cfg:[],ccfg:[],adj:[],promise:[],budget:[],sin:[],ret:[],resv:[],shelf:[],sloc:[],batch:[],apo:[]}};
var T=window.__opsT={tab:"dash",per:"m0"}, S=window.__opsS={tab:"alerts",q:"",draft:null,view:null,only:false,pw:false};
function esc(s){return escapeHtml(s==null?"":String(s));}
function at(s){return escapeAttr(s==null?"":String(s));}
function fm(n,d){return (+n||0).toLocaleString("en-US",{minimumFractionDigits:d||0,maximumFractionDigits:d||0});}
function cur(){return (state.settings&&state.settings.currency)||"ج.م";}
function G(k){return OPS.rows[k]||[];}
function me(){var u=curU()||{};return u.name||u.username||"";}
function iso(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function days(s){ if(!s) return null; var d=new Date(String(s).slice(0,10)+"T00:00:00"); if(isNaN(d)) return null; var n=new Date(); n=new Date(n.getFullYear(),n.getMonth(),n.getDate()); return Math.round((d-n)/864e5); }
function expChip(s){ var d=days(s); if(d==null) return '<span class="ops-chip n">—</span>'; if(d<0) return '<span class="ops-chip r">منتهي من '+(-d)+' يوم</span>'; if(d<=30) return '<span class="ops-chip y">باقي '+d+' يوم</span>'; return '<span class="ops-chip g">'+esc(String(s).slice(0,10))+'</span>'; }
async function load(force){
  if(OPS.loading||(OPS.loaded&&!force)) return; OPS.loading=true;
  try{ var r=await sb.from("ops_records").select("*").order("id",{ascending:true}); if(r.error) throw r.error;
    Object.keys(OPS.rows).forEach(function(k){OPS.rows[k]=[];});
    (r.data||[]).forEach(function(x){ if(OPS.rows[x.kind]) OPS.rows[x.kind].push(Object.assign({},x.data||{},{_id:x.id})); });
    OPS.loaded=true; OPS.err=""; }
  catch(e){ OPS.err=String((e&&e.message)||e); OPS.loaded=false; }
  finally{ OPS.loading=false; }
}
async function save(kind,rec){
  var data=Object.assign({},rec); delete data._id; var body={kind:kind,data:data,updated_at:new Date().toISOString()}, r;
  if(rec._id) r=await sb.from("ops_records").update(body).eq("id",rec._id).select(); else r=await sb.from("ops_records").insert(body).select();
  if(r.error) throw r.error; var row=(r.data||[])[0]; if(!row) throw new Error("لم يتم الحفظ (صلاحية قاعدة البيانات)");
  rec._id=row.id; if(G(kind).indexOf(rec)<0) OPS.rows[kind].push(rec); return rec;
}
async function del(kind,rec){
  var r=await sb.from("ops_records").delete().eq("id",rec._id).select(); if(r.error) throw r.error; if(!(r.data||[]).length) throw new Error("لم يتم الحذف (صلاحية قاعدة البيانات)");
  OPS.rows[kind]=G(kind).filter(function(x){return x!==rec;});
}
window.opsLoadData=function(){return load();};
window.opsTrWaybill=function(){var r=G("cfg").find(function(x){return x.key==="trWaybill";}); return !!(r&&r.on);};
function wbOpts(){ var a=[["","— اختر البوليصة —"]]; (state.shipments||[]).filter(function(sh){ try{ return typeof scopeDocOk!=="function"||scopeDocOk(sh);}catch(e){return true;} }).slice().sort(function(x,y){return String(y.date||"").localeCompare(String(x.date||""));}).forEach(function(sh){ a.push([sh.id,(sh.policyNo||"—")+" · "+(sh.customer||"")+" · "+String(sh.date||"").slice(0,10)]); }); return a; }
window.opsSysCardHtml=function(){
  setTimeout(async function(){ var b=document.getElementById("opsCfgBox"); if(!b) return; await load(); b=document.getElementById("opsCfgBox"); if(!b) return;
    if(OPS.err){ b.innerHTML='<span style="color:#8f2418">تعذر تحميل الإعداد: شغّل ملف SQL الخاص بجدول ops_records.</span>'; return; }
    b.innerHTML='<label style="display:flex;align-items:center;gap:8px;font-weight:700;cursor:pointer"><input type="checkbox" style="width:18px;height:18px" '+(window.opsTrWaybill()?'checked ':'')+(can("transport","edit")?'':'disabled ')+'onchange="opsCfgToggle(this)"> ربط رحلات النقل بالبوليصة</label>'; },0);
  return '<div class="chq-ind-section" style="margin-bottom:20px;padding:14px;border:2px solid #0f2a52;border-radius:12px;background:#f6f9ff"><div style="font-weight:900;color:#0f2a52;font-size:15px;margin-bottom:8px;padding-bottom:8px;border-bottom:2px dashed #9db4d8">🚛 مؤشرات النقل</div><p style="font-size:12.5px;color:var(--text-dim);line-height:1.8;margin:0 0 10px">مقفول (الأساسي): الرحلة بتتسجل من غير ربط ببوليصة. مفتوح: لازم تختار بوليصة من القائمة لكل رحلة، ومصروف الرحلة بيدخل في تكلفة البوليصة داخل «تحليل الربحية» (تبويب البوليصة). بيتحفظ فورًا عند التغيير.</p><div id="opsCfgBox">جاري التحميل…</div></div>';
};
window.opsCfgToggle=async function(el){
  if(!can("transport","edit")){ el.checked=!el.checked; return toast("ليس لديك صلاحية","err"); }
  var v=!!el.checked, rec=G("cfg").find(function(x){return x.key==="trWaybill";}); el.disabled=true;
  try{ if(rec){ await save("cfg",Object.assign({},rec,{on:v})); rec.on=v; } else { await save("cfg",{key:"trWaybill",on:v}); } toast(v?"تم تفعيل ربط الرحلات بالبوليصة":"تم إيقاف ربط الرحلات بالبوليصة","ok"); }
  catch(e){ el.checked=!v; toast("تعذر الحفظ: "+(e.message||e),"err"); } el.disabled=false;
};
function css(){
  if(document.getElementById("opsCss")) return; var s=document.createElement("style"); s.id="opsCss";
  s.textContent=
".ops{direction:rtl}.ops-head{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-bottom:14px}.ops-head h2{margin:0;font-size:20px;font-weight:800}.ops-head small{display:block;color:var(--text-dim);font-size:12px;margin-top:2px}.ops-sp{flex:1}"+
".ops-tabs{display:inline-flex;flex-wrap:wrap;background:var(--bg-3);border:1px solid var(--line);border-radius:12px;padding:4px;gap:4px}.ops-tab{border:0;background:transparent;padding:8px 16px;border-radius:9px;font-weight:700;font-size:13.5px;color:var(--text-dim)}.ops-tab.on{background:linear-gradient(135deg,#F4C542,#C48F10);color:#1a1405;box-shadow:0 2px 8px rgba(212,160,23,.35)}"+
".ops-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-bottom:14px}.ops-kpi{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px;position:relative;overflow:hidden}.ops-kpi::before{content:'';position:absolute;inset-block:0;inset-inline-start:0;width:4px;background:var(--kc,#D4A017)}.ops-kpi .t{font-size:12px;color:var(--text-dim);font-weight:700}.ops-kpi .v{font-size:22px;font-weight:800;margin:4px 0 2px;color:var(--kc,var(--text));font-variant-numeric:tabular-nums}.ops-kpi .v em{font-style:normal;font-size:12px;font-weight:600;color:var(--text-dim);margin-inline-start:4px}.ops-kpi .s{font-size:11.5px;color:var(--text-dim)}"+
".ops-card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px;min-width:0;margin-bottom:14px}.ops-card h3{margin:0 0 2px;font-size:15px;font-weight:800}.ops-card .sub{font-size:11.5px;color:var(--text-dim);margin-bottom:12px;line-height:1.7}"+
".ops-tools{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:12px}.ops-tools input,.ops-tools select{padding:8px 12px;border:1px solid var(--line-2);border-radius:9px;background:#fff;min-width:140px}.ops-tools label{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;white-space:nowrap}.ops-tools input[type=checkbox]{min-width:0;width:18px;height:18px;padding:0;flex:none}"+
".ops-wrap{overflow-x:auto;border:1px solid var(--line);border-radius:12px}.ops-tbl{width:100%;border-collapse:collapse;font-size:13px}.ops-tbl th{background:var(--bg-3);color:var(--gold-text);font-weight:800;padding:9px 10px;text-align:right;border-bottom:1px solid var(--line);white-space:nowrap;font-size:12px}.ops-tbl td{padding:8px 10px;border-bottom:1px solid var(--line);white-space:nowrap}.ops-tbl td.n,.ops-tbl th.n{text-align:left;font-variant-numeric:tabular-nums;direction:ltr}.ops-tbl tr.tot td{background:var(--sidebar-bg);font-weight:800}.ops-tbl small{display:block;color:var(--text-dim);font-size:11px}.ops-tbl .neg{color:#b42318;font-weight:700}.ops-tbl .pos{color:#1f7a4c;font-weight:700}.ops-tbl tr.bad td{background:#fdf1ef}"+
".ops-sec{margin:12px 0}.ops-sec h4{margin:0 0 4px;color:#0f2a52}.ops-tbl small{display:block;color:#7a8499;font-weight:400}.ops-tbl input.cnt,.ops-tbl input.mn,.ops-tbl input.cst{width:110px;padding:6px 8px;border:1px solid var(--line-2);border-radius:8px;text-align:left;direction:ltr}"+
".ops-chip{display:inline-block;padding:2px 9px;border-radius:20px;font-size:11.5px;font-weight:700}.ops-chip.r{background:#fbe3df;color:#8f2418}.ops-chip.y{background:#fbf0cf;color:#7a5c0b}.ops-chip.g{background:#dcf1e5;color:#175c3a}.ops-chip.n{background:#eceff3;color:#5b6676}"+
".ops-cat td{background:#eef2f9!important;color:#0f2a52;font-weight:800;font-size:12.5px}.ops-sumbar{position:sticky;top:0;z-index:5;background:#fffbea;border:1px solid #ecd9a0;border-radius:10px;padding:8px 12px;font-size:12.5px;margin-bottom:10px}.ops-empty{padding:28px;text-align:center;color:var(--text-dim)}.ops-note{font-size:11.5px;color:var(--text-dim);line-height:1.8;margin-top:10px}.ops-err{padding:16px;border:1px solid #e7b4ad;background:#fdf1ef;border-radius:12px;color:#8f2418;line-height:1.9}"+
".ops-ov{position:fixed;inset:0;background:rgba(10,20,40,.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:14px}.ops-md{background:#fff;border-radius:16px;width:min(620px,100%);max-height:92vh;overflow:auto;padding:18px;direction:rtl}.ops-md h3{margin:0 0 12px;font-size:17px;font-weight:800;color:#0f2a52}.ops-fg{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ops-fg .f{display:flex;flex-direction:column;gap:4px}.ops-fg .f.w{grid-column:1/-1}.ops-fg label{font-size:12px;font-weight:700;color:var(--text-dim)}.ops-fg input,.ops-fg select,.ops-fg textarea{padding:9px 10px;border:1px solid var(--line-2);border-radius:9px;background:#fff;font-size:14px;min-width:0}.ops-md .acts{display:flex;gap:8px;justify-content:flex-start;margin-top:14px;flex-wrap:wrap}"+
"@media(max-width:640px){.ops-kpis{grid-template-columns:1fr 1fr;gap:8px}.ops-kpi{padding:10px 11px}.ops-kpi .v{font-size:17px}.ops-kpi .t,.ops-kpi .s{font-size:10.5px}.ops-head h2{font-size:17px}.ops-tabs{width:100%}.ops-tab{flex:1 1 30%;padding:8px 6px;font-size:12.5px}.ops-tools input,.ops-tools select{min-width:0;flex:1 1 130px}.ops-card{padding:12px}.ops-fg{grid-template-columns:1fr}.ops-md{padding:14px}}"+
"@media(max-width:640px){#opsCntTbl input.cnt,#opsCntTbl input.cst{width:78px;padding:6px}#opsCntTbl th,#opsCntTbl td{padding:8px 6px}#opsCntTbl td:first-child{white-space:normal;min-width:80px}}@media print{.ops-noprint{display:none!important}}";
  document.head.appendChild(s);
}
function kpi(c,t,v,s,unit){return '<div class="ops-kpi" style="--kc:'+c+'"><div class="t">'+t+'</div><div class="v">'+v+(unit===false?'':'<em>'+esc(cur())+'</em>')+'</div><div class="s">'+s+'</div></div>';}
function tabsHtml(defs,on,fn){return '<div class="ops-tabs ops-noprint">'+defs.map(function(d){return '<button type="button" class="ops-tab'+(on===d[0]?' on':'')+'" onclick="'+fn+'(\''+d[0]+'\')">'+d[1]+'</button>';}).join("")+'</div>';}
function errBox(){return '<div class="ops-err"><b>جدول البيانات غير مهيأ أو تعذر الاتصال.</b><br>'+esc(OPS.err)+'<br>شغّل ملف SQL المرفق (جدول ops_records) في Supabase ثم حدّث الصفحة.</div>';}
/* ---------- نموذج إدخال عام ---------- */
function openForm(title,fields,rec,onSave){
  css(); closeForm(); var v=rec||{};
  var h=fields.map(function(f){ var val=v[f.k]!=null?v[f.k]:(f.def!=null?f.def:""), inp;
    if(f.t==="select") inp='<select id="opsf_'+f.k+'">'+f.o.map(function(o){return '<option value="'+at(o[0])+'"'+(String(o[0])===String(val)?' selected':'')+'>'+esc(o[1])+'</option>';}).join("")+'</select>';
    else if(f.t==="area") inp='<textarea id="opsf_'+f.k+'" rows="2">'+esc(val)+'</textarea>';
    else inp='<input id="opsf_'+f.k+'" type="'+(f.t||"text")+'"'+(f.t==="number"?' step="any" inputmode="decimal"':'')+' value="'+at(val)+'">';
    return '<div class="f'+(f.w?' w':'')+'"><label>'+esc(f.l)+(f.req?' *':'')+'</label>'+inp+'</div>'; }).join("");
  var d=document.createElement("div"); d.id="opsOv"; d.className="ops-ov";
  d.innerHTML='<div class="ops-md"><h3>'+esc(title)+'</h3><div class="ops-fg">'+h+'</div><div class="acts"><button type="button" class="btn" id="opsfSave">💾 حفظ</button><button type="button" class="btn ghost" onclick="opsClose()">إلغاء</button></div></div>';
  document.body.appendChild(d);
  document.getElementById("opsfSave").onclick=async function(){
    var out={}; for(var i=0;i<fields.length;i++){ var f=fields[i], el=document.getElementById("opsf_"+f.k), x=el?el.value.trim():"";
      if(f.req&&!x){ toast("املأ: "+f.l,"err"); return; }
      if(f.t==="number"){ if(x===""){x="";} else { var n=Number(x); if(!isFinite(n)||n<0){ toast("قيمة غير صحيحة: "+f.l,"err"); return; } x=n; } }
      out[f.k]=x; }
    var b=this; b.disabled=true; try{ await onSave(out); closeForm(); } catch(e){ toast("تعذر الحفظ: "+(e.message||e),"err"); b.disabled=false; }
  };
}
function closeForm(){var o=document.getElementById("opsOv"); if(o) o.remove();}
window.opsClose=closeForm;
function vehName(id){var v=G("veh").find(function(x){return String(x._id)===String(id);}); return v?(v.plate+(v.model?" · "+v.model:"")):"—";}
function drvName(id){var v=G("drv").find(function(x){return String(x._id)===String(id);}); return v?v.name:"—";}
function vehOpts(only){return [["","— اختر —"]].concat(G("veh").filter(function(v){return !only||v.status!=="out";}).map(function(v){return [v._id,v.plate+(v.model?" · "+v.model:"")];}));}
function drvOpts(){return [["","— بدون —"]].concat(G("drv").map(function(v){return [v._id,v.name];}));}
function rangeT(){var n=new Date(),y=n.getFullYear(),m=n.getMonth(),p=T.per; if(p==="all") return ["",""]; if(p==="m0") return [iso(new Date(y,m,1)),iso(new Date(y,m+1,0))]; if(p==="m3") return [iso(new Date(y,m-2,1)),iso(n)]; return [y+"-01-01",iso(n)];}
function inR(d,rg){d=String(d||"").slice(0,10); if(rg[0]&&d<rg[0]) return false; if(rg[1]&&d>rg[1]) return false; return true;}
var VST=[["active","شغالة"],["maint","في الصيانة"],["out","خارج الخدمة"]], COST=[["fuel","وقود"],["maint","صيانة / قطع غيار"],["tires","إطارات"],["insur","تأمين / ترخيص"],["other","أخرى"]];
function lbl(arr,k){var x=arr.find(function(a){return a[0]===k;}); return x?x[1]:(k||"—");}
/* ================= النقل ================= */
window.viewTransport=function(){ css(); return '<div class="ops" dir="rtl"><div class="ops-head"><div><h2>🚛 النقل والمركبات</h2><small>المركبات والسائقين والرحلات ومصروفات الوقود والصيانة</small></div><div class="ops-sp"></div><div id="opsTabs"></div></div><div id="opsBody"></div></div>'; };
window.renderTransport=async function(){
  var b=document.getElementById("opsBody"); if(!b) return;
  if(!OPS.loaded){ b.innerHTML='<div class="ops-card ops-empty">جاري التحميل…</div>'; await load(); if(currentPage!=="transport") return; b=document.getElementById("opsBody"); if(!b) return; }
  if(OPS.err){ b.innerHTML=errBox(); return; }
  document.getElementById("opsTabs").innerHTML=tabsHtml([["dash","لوحة النقل"],["veh","المركبات"],["drv","السائقين"],["trip","الرحلات"],["cost","المصروفات"]],T.tab,"opsTab");
  var f={dash:trDash,veh:trVeh,drv:trDrv,trip:trTrip,cost:trCost}[T.tab]; try{ b.innerHTML=f(); }catch(e){ console.error(e); b.innerHTML='<div class="ops-card ops-empty">تعذر العرض — '+esc(e.message||e)+'</div>'; }
};
window.opsTab=function(t){T.tab=t; renderTransport();};
window.opsPer=function(v){T.per=v; renderTransport();};
window.opsReload=async function(){await load(true); renderTransport();};
function perSel(){return '<select onchange="opsPer(this.value)">'+[["m0","الشهر الحالي"],["m3","آخر 3 شهور"],["ytd","السنة الحالية"],["all","كل الفترة"]].map(function(p){return '<option value="'+p[0]+'"'+(T.per===p[0]?' selected':'')+'>'+p[1]+'</option>';}).join("")+'</select>';}
function trDash(){
  var rg=rangeT(), trips=G("trip").filter(function(t){return inR(t.date,rg);}), costs=G("vcost").filter(function(t){return inR(t.date,rg);});
  var rev=0,km=0,xp=0,fuel=0,mt=0,oth=0; trips.forEach(function(t){rev+=+t.revenue||0;km+=+t.km||0;xp+=+t.expense||0;}); costs.forEach(function(c){var a=+c.amount||0; if(c.kind==="fuel")fuel+=a; else if(c.kind==="maint"||c.kind==="tires")mt+=a; else oth+=a;});
  var tc=xp+fuel+mt+oth, net=rev-tc, act=G("veh").filter(function(v){return v.status==="active";}).length;
  var al=[]; G("veh").forEach(function(v){ [["licenseExp","رخصة المركبة"],["insuranceExp","تأمين المركبة"]].forEach(function(p){var d=days(v[p[0]]); if(d!=null&&d<=30) al.push({d:d,w:p[1],n:v.plate,x:v[p[0]]});}); });
  G("drv").forEach(function(v){var d=days(v.licenseExp); if(d!=null&&d<=30) al.push({d:d,w:"رخصة السائق",n:v.name,x:v.licenseExp});});
  al.sort(function(a,b){return a.d-b.d;});
  var rows=G("veh").map(function(v){ var tr=trips.filter(function(t){return String(t.vehId)===String(v._id);}), cs=costs.filter(function(c){return String(c.vehId)===String(v._id);}), r={v:v,n:tr.length,km:0,rev:0,xp:0,fuel:0,mt:0,oth:0,liters:0};
    tr.forEach(function(t){r.km+=+t.km||0;r.rev+=+t.revenue||0;r.xp+=+t.expense||0;}); cs.forEach(function(c){var a=+c.amount||0; if(c.kind==="fuel"){r.fuel+=a;r.liters+=+c.liters||0;} else if(c.kind==="maint"||c.kind==="tires")r.mt+=a; else r.oth+=a;});
    r.cost=r.xp+r.fuel+r.mt+r.oth; r.net=r.rev-r.cost; return r; }).sort(function(a,b){return b.net-a.net;});
  window.__opsDashRows=rows;
  var th='<th>المركبة</th><th class="n">رحلات</th><th class="n">كم</th><th class="n">إيراد النقل</th><th class="n">وقود</th><th class="n">صيانة وإطارات</th><th class="n">أخرى + مصروف رحلات</th><th class="n">الصافي</th><th class="n">تكلفة / كم</th>';
  var body=rows.map(function(r){return '<tr><td><b>'+esc(r.v.plate)+'</b><small>'+esc(r.v.model||"")+'</small></td><td class="n">'+r.n+'</td><td class="n">'+fm(r.km)+'</td><td class="n">'+fm(r.rev)+'</td><td class="n">'+fm(r.fuel)+'</td><td class="n">'+fm(r.mt)+'</td><td class="n">'+fm(r.oth+r.xp)+'</td><td class="n '+(r.net<0?'neg':'pos')+'">'+fm(r.net)+'</td><td class="n">'+(r.km?fm(r.cost/r.km,2):'—')+'</td></tr>';}).join("");
  var t0=rows.reduce(function(a,r){a.n+=r.n;a.km+=r.km;a.rev+=r.rev;a.f+=r.fuel;a.m+=r.mt;a.o+=r.oth+r.xp;return a;},{n:0,km:0,rev:0,f:0,m:0,o:0});
  var foot=rows.length?'<tr class="tot"><td>الإجمالي</td><td class="n">'+t0.n+'</td><td class="n">'+fm(t0.km)+'</td><td class="n">'+fm(t0.rev)+'</td><td class="n">'+fm(t0.f)+'</td><td class="n">'+fm(t0.m)+'</td><td class="n">'+fm(t0.o)+'</td><td class="n">'+fm(net)+'</td><td class="n">'+(km?fm(tc/km,2):'—')+'</td></tr>':'';
  var alh=al.length?'<div class="ops-wrap"><table class="ops-tbl"><thead><tr><th>البند</th><th>الاسم / اللوحة</th><th>تاريخ الانتهاء</th><th>الحالة</th></tr></thead><tbody>'+al.map(function(a){return '<tr class="'+(a.d<0?'bad':'')+'"><td>'+a.w+'</td><td><b>'+esc(a.n)+'</b></td><td>'+esc(String(a.x).slice(0,10))+'</td><td>'+expChip(a.x)+'</td></tr>';}).join("")+'</tbody></table></div>':'<div class="ops-empty">لا توجد تراخيص أو تأمينات تنتهي خلال 30 يوم</div>';
  return '<div class="ops-tools ops-noprint">'+perSel()+'<button type="button" class="btn ghost" onclick="opsReload()">↻ تحديث</button><button type="button" class="btn ghost" onclick="opsXlsDash()">⬇ Excel</button></div>'+
   '<div class="ops-kpis">'+kpi("#0f2a52","المركبات الشغالة",String(act),G("veh").length+" مركبة إجمالًا",false)+kpi("#B8891A","إيراد النقل",fm(rev),trips.length+" رحلة / "+fm(km)+" كم")+kpi("#c0392b","إجمالي المصروفات",fm(tc),"وقود "+fm(fuel)+" · صيانة "+fm(mt))+kpi(net<0?"#c0392b":"#1f7a4c","صافي النقل",fm(net),km?("تكلفة الكيلو "+fm(tc/km,2)):"—")+'</div>'+
   '<div class="ops-card"><h3>⏰ تنبيهات التراخيص والتأمين</h3><div class="sub">خلال 30 يوم أو منتهية</div>'+alh+'</div>'+
   '<div class="ops-card"><h3>📋 أداء المركبات</h3><div class="sub">إيراد النقل هو أجرة الرحلات المسجلة (لو اتسجلت). المصروفات من تبويب المصروفات وتبويب الرحلات.</div>'+(rows.length?'<div class="ops-wrap"><table class="ops-tbl"><thead><tr>'+th+'</tr></thead><tbody>'+foot+body+'</tbody></table></div>':'<div class="ops-empty">أضف مركبات من تبويب المركبات</div>')+'</div>';
}
window.opsXlsDash=function(){ try{ trDash(); var rows=window.__opsDashRows||[]; var a=[["المركبة","الموديل","رحلات","كم","إيراد النقل","وقود","صيانة وإطارات","أخرى","مصروف رحلات","الصافي"]]; rows.forEach(function(r){a.push([r.v.plate,r.v.model||"",r.n,r.km,r.rev,r.fuel,r.mt,r.oth,r.xp,r.net]);}); xls(a,"أداء المركبات","transport_vehicles"); }catch(e){toast("تعذر التصدير","err");} };
function xls(aoa,name,file){var ws=XLSX.utils.aoa_to_sheet(aoa),wb=XLSX.utils.book_new(); wb.Workbook={Views:[{RTL:true}]}; XLSX.utils.book_append_sheet(wb,ws,name); XLSX.writeFile(igXlsxPolish(wb),file+"_"+new Date().toISOString().slice(0,10)+".xlsx");}
function addBtn(fn,l){return can("transport","add")?'<button type="button" class="btn ops-noprint" onclick="'+fn+'()">＋ '+l+'</button>':'';}
function rowBtns(kind,id){var o=''; if(can("transport","edit")) o+='<button type="button" class="btn ghost" onclick="opsEdit(\''+kind+'\','+id+')">✎</button> '; if(can("transport","delete")) o+='<button type="button" class="btn ghost" onclick="opsRemove(\''+kind+'\','+id+')">🗑</button>'; return o;}
function trVeh(){
  var r=G("veh").map(function(v){return '<tr><td><b>'+esc(v.plate)+'</b></td><td>'+esc(v.model||"—")+'</td><td>'+esc(v.vtype||"—")+'</td><td class="n">'+(v.capacity===""||v.capacity==null?'—':fm(v.capacity,2))+'</td><td><span class="ops-chip '+(v.status==="active"?'g':v.status==="maint"?'y':'r')+'">'+lbl(VST,v.status)+'</span></td><td>'+expChip(v.licenseExp)+'</td><td>'+expChip(v.insuranceExp)+'</td><td>'+esc(drvName(v.drvId))+'</td><td>'+rowBtns("veh",v._id)+'</td></tr>';}).join("");
  return '<div class="ops-card"><div class="ops-tools"><h3 style="margin:0">المركبات ('+G("veh").length+')</h3><div class="ops-sp"></div>'+addBtn("opsAddVeh","مركبة")+'</div>'+(r?'<div class="ops-wrap"><table class="ops-tbl"><thead><tr><th>اللوحة</th><th>الموديل</th><th>النوع</th><th class="n">الحمولة</th><th>الحالة</th><th>الترخيص</th><th>التأمين</th><th>السائق الأساسي</th><th></th></tr></thead><tbody>'+r+'</tbody></table></div>':'<div class="ops-empty">لا توجد مركبات</div>')+'</div>';
}
function trDrv(){
  var r=G("drv").map(function(v){return '<tr><td><b>'+esc(v.name)+'</b></td><td dir="ltr" style="text-align:right">'+esc(v.phone||"—")+'</td><td>'+esc(v.licenseNo||"—")+'</td><td>'+expChip(v.licenseExp)+'</td><td><span class="ops-chip '+(v.status==="off"?'r':'g')+'">'+(v.status==="off"?'موقوف':'شغال')+'</span></td><td>'+rowBtns("drv",v._id)+'</td></tr>';}).join("");
  return '<div class="ops-card"><div class="ops-tools"><h3 style="margin:0">السائقين ('+G("drv").length+')</h3><div class="ops-sp"></div>'+addBtn("opsAddDrv","سائق")+'</div>'+(r?'<div class="ops-wrap"><table class="ops-tbl"><thead><tr><th>الاسم</th><th>الموبايل</th><th>رقم الرخصة</th><th>انتهاء الرخصة</th><th>الحالة</th><th></th></tr></thead><tbody>'+r+'</tbody></table></div>':'<div class="ops-empty">لا يوجد سائقين</div>')+'</div>';
}
function trTrip(){
  var rg=rangeT(), l=G("trip").filter(function(t){return inR(t.date,rg);}).sort(function(a,b){return String(b.date).localeCompare(String(a.date));});
  var r=l.map(function(t){return '<tr><td>'+esc(String(t.date).slice(0,10))+'</td><td><b>'+esc(vehName(t.vehId))+'</b></td><td>'+esc(drvName(t.drvId))+'</td><td>'+((t.from||t.to)?esc(t.from||"—")+' ← '+esc(t.to||"—"):'—')+'</td><td>'+esc(t.ref||"—")+'</td><td class="n">'+fm(t.km)+'</td><td class="n">'+fm(t.revenue)+'</td><td class="n">'+fm(t.expense)+'</td><td>'+rowBtns("trip",t._id)+'</td></tr>';}).join("");
  return '<div class="ops-card"><div class="ops-tools">'+perSel()+'<div class="ops-sp"></div>'+addBtn("opsAddTrip","رحلة")+'</div>'+(r?'<div class="ops-wrap"><table class="ops-tbl"><thead><tr><th>التاريخ</th><th>المركبة</th><th>السائق</th><th>المسار</th><th>مرجع (بوليصة / أمر)</th><th class="n">كم</th><th class="n">الأجرة</th><th class="n">مصروف الرحلة</th><th></th></tr></thead><tbody>'+r+'</tbody></table></div>':'<div class="ops-empty">لا توجد رحلات في الفترة</div>')+'</div>';
}
function trCost(){
  var rg=rangeT(), l=G("vcost").filter(function(t){return inR(t.date,rg);}).sort(function(a,b){return String(b.date).localeCompare(String(a.date));});
  var r=l.map(function(t){return '<tr><td>'+esc(String(t.date).slice(0,10))+'</td><td><b>'+esc(vehName(t.vehId))+'</b></td><td>'+lbl(COST,t.kind)+'</td><td class="n">'+fm(t.amount)+'</td><td class="n">'+(t.liters?fm(t.liters,1):'—')+'</td><td class="n">'+(t.odo?fm(t.odo):'—')+'</td><td>'+esc(t.vendor||"")+'</td><td>'+rowBtns("vcost",t._id)+'</td></tr>';}).join("");
  var tot=l.reduce(function(a,t){return a+(+t.amount||0);},0);
  return '<div class="ops-card"><div class="ops-tools">'+perSel()+'<div class="ops-sp"></div>'+addBtn("opsAddCost","مصروف")+'</div>'+(r?'<div class="ops-wrap"><table class="ops-tbl"><thead><tr><th>التاريخ</th><th>المركبة</th><th>النوع</th><th class="n">المبلغ</th><th class="n">لترات</th><th class="n">العداد</th><th>الجهة</th><th></th></tr></thead><tbody><tr class="tot"><td colspan="3">الإجمالي ('+l.length+')</td><td class="n">'+fm(tot)+'</td><td colspan="4"></td></tr>'+r+'</tbody></table></div>':'<div class="ops-empty">لا توجد مصروفات في الفترة</div>')+'<div class="ops-note">المصروف هنا للمتابعة التشغيلية فقط ولا يولّد قيد محاسبي. سجّل القيد من شاشة المصروفات المعتادة.</div></div>';
}
var FORMS={
  veh:{t:"مركبة",f:function(){return [{k:"plate",l:"رقم اللوحة",req:1},{k:"model",l:"الموديل / الماركة"},{k:"vtype",l:"نوع المركبة (تريلا / نقل ثقيل…)"},{k:"capacity",l:"الحمولة",t:"number"},{k:"status",l:"الحالة",t:"select",o:VST,def:"active"},{k:"drvId",l:"السائق الأساسي",t:"select",o:drvOpts()},{k:"licenseExp",l:"انتهاء الترخيص",t:"date"},{k:"insuranceExp",l:"انتهاء التأمين",t:"date"},{k:"notes",l:"ملاحظات",t:"area",w:1}];}},
  drv:{t:"سائق",f:function(){return [{k:"name",l:"الاسم",req:1},{k:"phone",l:"الموبايل"},{k:"licenseNo",l:"رقم الرخصة"},{k:"licenseExp",l:"انتهاء الرخصة",t:"date"},{k:"status",l:"الحالة",t:"select",o:[["on","شغال"],["off","موقوف"]],def:"on"},{k:"notes",l:"ملاحظات",t:"area",w:1}];}},
  trip:{t:"رحلة",f:function(){return [{k:"date",l:"التاريخ",t:"date",req:1,def:today()},{k:"vehId",l:"المركبة",t:"select",o:vehOpts(true),req:1},{k:"drvId",l:"السائق",t:"select",o:drvOpts()},{k:"from",l:"من"},{k:"to",l:"إلى"},(window.opsTrWaybill()?{k:"wbId",l:"البوليصة",t:"select",o:wbOpts(),req:1,w:1}:{k:"ref",l:"مرجع (رقم بوليصة / أمر بيع) — اختياري"}),{k:"km",l:"المسافة (كم)",t:"number"},{k:"revenue",l:"أجرة النقل (لو بتتحاسب)",t:"number"},{k:"expense",l:"مصروف الرحلة (طريق / بدل سائق)",t:"number"},{k:"notes",l:"ملاحظات",t:"area",w:1}];}},
  vcost:{t:"مصروف",f:function(){return [{k:"date",l:"التاريخ",t:"date",req:1,def:today()},{k:"vehId",l:"المركبة",t:"select",o:vehOpts(false),req:1},{k:"kind",l:"النوع",t:"select",o:COST,def:"fuel"},{k:"amount",l:"المبلغ",t:"number",req:1},{k:"liters",l:"اللترات (للوقود)",t:"number"},{k:"odo",l:"قراءة العداد",t:"number"},{k:"vendor",l:"الجهة / الورشة / المحطة"},{k:"notes",l:"ملاحظات",t:"area",w:1}];}}
};
function addNew(kind){ if(!can("transport","add")) return toast("ليس لديك صلاحية","err"); var F=FORMS[kind]; if(kind==="trip"&&!G("veh").length) return toast("أضف مركبة أولًا","err"); if(kind==="vcost"&&!G("veh").length) return toast("أضف مركبة أولًا","err");
  openForm("إضافة "+F.t,F.f(),null,async function(o){ fixWb(kind,o); await save(kind,o); toast("تمت الإضافة","ok"); renderTransport(); }); }
function fixWb(kind,o){ if(kind==='trip'&&o.wbId!==undefined&&o.wbId!==''){ var sh=(state.shipments||[]).find(function(x){return String(x.id)===String(o.wbId);}); if(sh) o.ref=sh.policyNo||o.ref||''; } }
window.opsAddVeh=function(){addNew("veh");}; window.opsAddDrv=function(){addNew("drv");}; window.opsAddTrip=function(){addNew("trip");}; window.opsAddCost=function(){addNew("vcost");};
window.opsEdit=function(kind,id){ if(!can("transport","edit")) return toast("ليس لديك صلاحية","err"); var rec=G(kind).find(function(x){return x._id===id;}); if(!rec) return; var F=FORMS[kind];
  openForm("تعديل "+F.t,F.f(),rec,async function(o){ fixWb(kind,o); var n=Object.assign({},rec,o); await save(kind,n); Object.assign(rec,o); toast("تم التعديل","ok"); renderTransport(); }); };
window.opsRemove=async function(kind,id){ if(!can("transport","delete")) return toast("ليس لديك صلاحية","err"); var rec=G(kind).find(function(x){return x._id===id;}); if(!rec) return;
  if(kind==="veh"&&(G("trip").concat(G("vcost")).some(function(x){return String(x.vehId)===String(id);}))) return toast("المركبة عليها رحلات أو مصروفات — غيّر حالتها لخارج الخدمة بدل الحذف","err");
  if(kind==="drv"&&(G("trip").concat(G("veh")).some(function(x){return String(x.drvId)===String(id);}))) return toast("السائق مرتبط برحلات أو مركبات — غيّر حالته لموقوف بدل الحذف","err");
  if(!await askConfirm("تأكيد الحذف؟")) return; try{ await del(kind,rec); toast("تم الحذف","ok"); renderTransport(); }catch(e){ toast("تعذر الحذف: "+(e.message||e),"err"); } };
/* ================= تنبيهات المخزون والجرد ================= */
window.viewStockControl=function(){ css(); return '<div class="ops" dir="rtl"><div class="ops-head"><div><h2>📦 تنبيهات المخزون والجرد</h2><small>الحد الأدنى لكل صنف + جرد دوري بفروقات — قراءة من أرصدة المخزون</small></div><div class="ops-sp"></div><div id="opsTabs"></div><button type="button" class="btn ghost" onclick="opsPdf()">👁 عرض PDF</button></div><div id="opsBody"></div></div>'; };
function ikey(r){return (r.diameter||"")+"|"+(r.item_type||"");}
function iname(k){var p=k.split("|"); return [p[0],p[1]].filter(Boolean).join(" · ")||"—";}
function itemsAgg(){ var m=new Map(), pw=S.pw;
  (invBalances()||[]).forEach(function(r){var ik=ikey(r), k=pw?("W"+r.warehouse_id+"::"+ik):ik, x=m.get(k); if(!x){x={key:k,ik:ik,wid:pw?String(r.warehouse_id):"",wh:pw?(r.warehouse_name||r.warehouse_code||""):"",qty:0,val:0}; m.set(k,x);} x.qty+=+r.balance||0; x.val+=+r.value||0;});
  G("minlvl").forEach(function(r){ var k=String(r.key), isW=k.charAt(0)==="W"&&k.indexOf("::")>0; if(isW!==!!pw) return; if(!m.has(k)) m.set(k,{key:k,ik:isW?k.split("::")[1]:k,wid:isW?k.slice(1,k.indexOf("::")):"",wh:isW?(r.whName||""):"",qty:0,val:0}); });
  return Array.from(m.values()); }
function nm(x){return iname(x.ik)+(x.wh?" — "+x.wh:"");}
function leadDays(){var r=G("cfg").find(function(x){return x.key==="leadDays";}); return r&&+r.v>0?+r.v:7;}
function usage90(){ var u=new Map(), from=iso(new Date(Date.now()-90*864e5)); (inventoryRows||[]).forEach(function(r){ if(r.movement_type!=="issue") return; if(String(r.movement_date||"").slice(0,10)<from) return; var ik=ikey(r), k=S.pw?("W"+r.warehouse_id+"::"+ik):ik; u.set(k,(u.get(k)||0)+Math.abs(+r.qty||0)); }); return u; }
function minOf(k){var r=G("minlvl").find(function(x){return x.key===k;}); return r&&r.min!==""&&r.min!=null?+r.min:null;}
window.renderStockControl=async function(){
  var b=document.getElementById("opsBody"); if(!b) return;
  b.innerHTML='<div class="ops-card ops-empty">جاري التحميل…</div>';
  await load(); var w=0; if(typeof inventoryLoad==="function"&&!inventoryRows.length&&!inventoryError){ await inventoryLoad(); }
  while(inventoryLoading&&w<40){ await new Promise(function(r){setTimeout(r,250);}); w++; }
  if(currentPage!=="stockControl") return; b=document.getElementById("opsBody"); if(!b) return;
  if(OPS.err){ b.innerHTML=errBox(); return; }
  if(inventoryError){ b.innerHTML='<div class="ops-err"><b>تعذر تحميل حركات المخزون.</b><br>'+esc(inventoryError)+'</div>'; return; }
  document.getElementById("opsTabs").innerHTML=tabsHtml([["alerts","التنبيهات"],["min","الحد الأدنى"],["count","الجرد"]],S.tab,"opsSTab");
  try{ b.innerHTML={alerts:scAlerts,min:scMin,count:scCount}[S.tab](); }catch(e){ console.error(e); b.innerHTML='<div class="ops-card ops-empty">تعذر العرض — '+esc(e.message||e)+'</div>'; }
};
window.opsPdf=function(){
  const b=document.getElementById("opsBody"); if(!b||!b.innerHTML.trim()){ toast("لا توجد بيانات","warn"); return; }
  openReportPreview(igPdfDocHtml("تنبيهات المخزون والجرد",igPdfStripHtml(b.innerHTML)),"تنبيهات المخزون والجرد");
};
window.opsSTab=function(t){S.tab=t;S.view=null;renderStockControl();};
function scAlerts(){
  var us=usage90(), ld=leadDays();
  var l=itemsAgg().map(function(x){var mn=minOf(x.key); x.min=mn; x.st=x.qty<0?"neg":(mn==null?"nomin":(x.qty<=0?"zero":(x.qty<mn?"low":"ok"))); x.avg=(us.get(x.key)||0)/90; x.cover=x.avg>0&&x.qty>0?x.qty/x.avg:null; x.sug=x.avg>0?Math.max(0,Math.ceil(x.avg*(ld+30)-x.qty)):0; return x;});
  var cnt={low:0,zero:0,neg:0,nomin:0,ok:0}; l.forEach(function(x){cnt[x.st]++;});
  var shown=l.filter(function(x){return !S.only||x.st==="low"||x.st==="zero"||x.st==="neg";}).sort(function(a,b){var o={neg:0,zero:1,low:2,nomin:3,ok:4}; return o[a.st]-o[b.st]||nm(a).localeCompare(nm(b),"ar");});
  var chip={neg:'<span class="ops-chip r">رصيد سالب</span>',zero:'<span class="ops-chip r">نفد</span>',low:'<span class="ops-chip y">تحت الحد</span>',nomin:'<span class="ops-chip n">بدون حد</span>',ok:'<span class="ops-chip g">كافي</span>'};
  var rows=shown.map(function(x){return '<tr class="'+((x.st==="low"||x.st==="zero"||x.st==="neg")?'bad':'')+'"><td><b>'+esc(nm(x))+'</b></td><td class="n">'+fm(x.qty,2)+'</td><td class="n">'+(x.min==null?'—':fm(x.min,2))+'</td><td class="n">'+(x.min!=null&&x.qty<x.min?fm(x.min-x.qty,2):'—')+'</td><td class="n">'+(x.avg>0?fm(x.avg,2):'—')+'</td><td class="n">'+(x.cover==null?'—':fm(x.cover,0)+' يوم')+'</td><td class="n"><b>'+(x.sug>0?fm(x.sug,0):'—')+'</b></td><td>'+chip[x.st]+'</td></tr>';}).join("");
  return '<div class="ops-kpis">'+kpi("#c0392b","تحت الحد أو نفد",String(cnt.low+cnt.zero),"محتاج توريد",false)+kpi("#c0392b","أرصدة سالبة",String(cnt.neg),"تحتاج مراجعة حركات",false)+kpi("#1f7a4c","كافي",String(cnt.ok),"فوق الحد الأدنى",false)+kpi("#8a94a3","بدون حد أدنى",String(cnt.nomin),"حدد الحد من تبويب الحد الأدنى",false)+'</div>'+
   '<div class="ops-card"><div class="ops-tools ops-noprint">'+modeSel()+'<label><input type="checkbox" onchange="opsOnly(this.checked)"'+(S.only?' checked':'')+'> التنبيهات بس</label><label>مدة التوريد (يوم) <input type="number" min="1" step="1" value="'+ld+'" style="min-width:0;width:80px" onchange="opsLead(this)"></label><div class="ops-sp"></div><button type="button" class="btn ghost" onclick="opsXlsAlerts()">⬇ Excel</button></div>'+(rows?'<div class="ops-wrap"><table class="ops-tbl"><thead><tr><th>الصنف</th><th class="n">الرصيد</th><th class="n">الحد الأدنى</th><th class="n">العجز</th><th class="n">متوسط الصرف / يوم</th><th class="n">يكفي</th><th class="n">مقترح للطلب</th><th>الحالة</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<div class="ops-empty">لا توجد بيانات</div>')+'<div class="ops-note">متوسط الصرف من آخر 90 يوم. المقترح للطلب = متوسط الصرف × (مدة التوريد + 30 يوم تغطية) − الرصيد الحالي، ويظهر فقط للأصناف اللي لها صرف. اقتراح استرشادي ولا ينشئ أمر شراء.</div></div>';
}
function modeSel(){return '<select onchange="opsPw(this.value)"><option value="0"'+(S.pw?'':' selected')+'>كل المخازن مجمّعة</option><option value="1"'+(S.pw?' selected':'')+'>حسب المخزن</option></select>';}
window.opsPw=function(v){S.pw=v==="1";renderStockControl();};
window.opsLead=async function(el){ var n=Number(el.value); if(!isFinite(n)||n<1){ toast("قيمة غير صحيحة","err"); el.value=leadDays(); return; } if(!can("stockControl","edit")){ toast("ليس لديك صلاحية","err"); el.value=leadDays(); return; }
  var rec=G("cfg").find(function(x){return x.key==="leadDays";}); try{ if(rec){ await save("cfg",Object.assign({},rec,{v:n})); rec.v=n; } else await save("cfg",{key:"leadDays",v:n}); renderStockControl(); }catch(e){ toast("تعذر الحفظ: "+(e.message||e),"err"); } };
window.opsOnly=function(v){S.only=!!v;renderStockControl();};
window.opsXlsAlerts=function(){try{var a=[["الصنف","الرصيد","الحد الأدنى","العجز"]]; itemsAgg().forEach(function(x){var mn=minOf(x.key); a.push([nm(x),Math.round(x.qty*1000)/1000,mn==null?"":mn,(mn!=null&&x.qty<mn)?Math.round((mn-x.qty)*1000)/1000:""]);}); xls(a,"تنبيهات المخزون","stock_alerts");}catch(e){toast("تعذر التصدير","err");}};
function scMin(){
  var ed=can("stockControl","edit"), l=itemsAgg().sort(function(a,b){return nm(a).localeCompare(nm(b),"ar");});
  var rows=l.map(function(x,i){var mn=minOf(x.key); return '<tr><td><b>'+esc(nm(x))+'</b></td><td class="n">'+fm(x.qty,2)+'</td><td class="n"><input class="mn" type="number" min="0" step="any" inputmode="decimal" data-k="'+at(x.key)+'" data-wh="'+at(x.wh)+'" value="'+(mn==null?'':mn)+'" placeholder="—"'+(ed?'':' disabled')+' onchange="opsSetMin(this)"></td></tr>';}).join("");
  return '<div class="ops-card"><h3>الحد الأدنى لكل صنف</h3><div class="ops-tools ops-noprint">'+modeSel()+'</div><div class="sub">اكتب الكمية اللي تحتها يظهر تنبيه. يتحفظ تلقائيًا بعد ما تسيب الخانة. فاضي = بدون حد.</div>'+(rows?'<div class="ops-wrap"><table class="ops-tbl"><thead><tr><th>الصنف</th><th class="n">الرصيد الحالي</th><th class="n">الحد الأدنى</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<div class="ops-empty">لا توجد أصناف</div>')+'</div>';
}
window.opsSetMin=async function(el){
  if(!can("stockControl","edit")) return toast("ليس لديك صلاحية","err"); var k=el.dataset.k, v=el.value.trim(), rec=G("minlvl").find(function(x){return x.key===k;});
  if(v!==""){ var n=Number(v); if(!isFinite(n)||n<0){ toast("قيمة غير صحيحة","err"); el.value=rec&&rec.min!=null?rec.min:""; return; } v=n; }
  if(!rec&&v==="") return; el.disabled=true;
  try{ if(rec){ if(v===""){ await del("minlvl",rec); } else { var n2=Object.assign({},rec,{min:v}); await save("minlvl",n2); rec.min=v; } } else { await save("minlvl",{key:k,min:v,whName:el.dataset.wh||""}); }
    toast("تم الحفظ","ok"); }catch(e){ toast("تعذر الحفظ: "+(e.message||e),"err"); el.value=rec&&rec.min!=null?rec.min:""; } el.disabled=false; };
function scCount(){
  if(S.view){ return countView(S.view); }
  if(S.draft){ return countDraft(); }
  var l=G("count").slice().sort(function(a,b){return String(b.date).localeCompare(String(a.date))||b._id-a._id;});
  var rows=l.map(function(c){var dv=0,nv=0; (c.lines||[]).forEach(function(x){var d=(+x.counted||0)-(+x.sys||0); if(Math.abs(d)>0.0005){nv++; dv+=d*(+x.avg||0);}}); return '<tr><td>'+esc(String(c.date).slice(0,10))+'</td><td><b>'+esc(c.whName||"")+'</b></td><td class="n">'+(c.lines||[]).length+'</td><td class="n">'+nv+'</td><td class="n '+(dv<0?'neg':dv>0?'pos':'')+'">'+fm(dv)+'</td><td>'+stChip(c)+'</td><td>'+esc(c.by||"")+'</td><td><button type="button" class="btn ghost" onclick="opsCountOpen('+c._id+')">عرض</button>'+(can("stockControl","delete")&&c.status!=="approved"?' <button type="button" class="btn ghost" onclick="opsCountDel('+c._id+')">🗑</button>':'')+'</td></tr>';}).join("");
  var wh=whLeafList().map(function(w){return '<option value="'+at(w.id)+'">'+esc(w.name||w.code||"")+'</option>';}).join("");
  var add=can("stockControl","add")?'<div class="ops-tools ops-noprint"><select id="opsCntWh"><option value="">اختر المخزن</option>'+wh+'</select><input type="date" id="opsCntDate" value="'+today()+'"><select id="opsCntUnit" title="وحدة العرض"><option value="base">الوحدة الأساسية</option><option value="used">وحدة التعامل</option></select><button type="button" class="btn" onclick="opsCountNew()">＋ جرد جديد (تحميل كل الأصناف)</button></div>':'';
  return cfgCard()+'<div class="ops-card"><h3>الجرد الدوري</h3><div class="sub">الجرد بيسجل الفروقات بين الرصيد الدفتري والعدّ الفعلي للمراجعة. ما بيعدّلش أرصدة المخزون — التسوية بتتم بمستند مخزني منفصل بعد اعتماد الفروقات.</div>'+add+(rows?'<div class="ops-wrap"><table class="ops-tbl"><thead><tr><th>التاريخ</th><th>المخزن</th><th class="n">أصناف</th><th class="n">أصناف بها فرق</th><th class="n">قيمة الفرق</th><th>الحالة</th><th>أجراه</th><th></th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<div class="ops-empty">لا توجد عمليات جرد</div>')+'</div>';
}
window.opsCountNew=function(){
  var wid=document.getElementById("opsCntWh").value, d=document.getElementById("opsCntDate").value; if(!wid) return toast("اختر المخزن","err"); if(!d) return toast("اختر التاريخ","err"); if(d>iso(new Date())) return toast("تاريخ الجرد لا يكون في المستقبل","err");
  var w=whLeafList().find(function(x){return String(x.id)===String(wid);});
  var rows=(inventoryRows||[]).filter(function(r){return String(r.movement_date||"").slice(0,10)<=d;});
  var all=invBalances(rows)||[], avgAll=new Map(); all.forEach(function(r){var k=ikey(r),a=avgAll.get(k)||{q:0,v:0}; a.q+=+r.balance||0; a.v+=+r.value||0; avgAll.set(k,a);});
  var m=new Map(); all.filter(function(r){return String(r.warehouse_id)===String(wid);}).forEach(function(r){var k=ikey(r),x=m.get(k)||{key:k,sys:0,val:0}; x.sys+=+r.balance||0; x.val+=+r.value||0; m.set(k,x);});
  (inventoryRows||[]).forEach(function(r){var k=ikey(r); if(!m.has(k)) m.set(k,{key:k,sys:0,val:0});});
  var have={}; Array.from(m.keys()).forEach(function(k){have[k.split("|")[0]]=1;}); (typeof itemNames==="function"?itemNames():[]).forEach(function(n){ if(!have[n]) m.set(n+"|",{key:n+"|",sys:0,val:0}); });
  var mode=(document.getElementById("opsCntUnit")||{}).value==="used"?"used":"base";
  var lines=Array.from(m.values()).map(function(x){ var av=x.sys>0.0005?x.val/x.sys:((avgAll.get(x.key)&&avgAll.get(x.key).q>0.0005)?avgAll.get(x.key).v/avgAll.get(x.key).q:0); var dia=x.key.split("|")[0]; var cat="بدون تصنيف"; try{ cat=prClsName(dia)||cat; }catch(e){}
    return {key:x.key,name:iname(x.key),cat:cat,dia:dia,baseUnit:(function(){try{return iuBaseUnitName(dia)||"";}catch(e){return "";}})(),dNo:uNo(dia,mode),sys:Math.round(x.sys*1000)/1000,avg:Math.round(av*100)/100,counted:""}; });
  lines.forEach(function(x){ x.unit=(x.dNo===""||x.dNo==null)?x.baseUnit:(iuUnitName(x.dNo)||x.baseUnit); x.cT=""; x.aT=String(r6(dc(x,x.avg))); });
  lines.sort(function(a,b){return a.cat.localeCompare(b.cat,"ar")||a.name.localeCompare(b.name,"ar");});
  if(!lines.length) return toast("لا توجد أصناف","err");
  S.draft={unitMode:mode,date:d,whId:String(wid),whName:(w&&(w.name||w.code))||"",lines:lines,note:"",by:me(),hideZero:false}; renderStockControl();
};
function uEnt(dia,mode){ try{ var a=iuOf(dia), b=iuBase(dia); if(mode==="used"){ var u=a.filter(function(x){return x.used;})[0]; if(u) return u; } return b||null; }catch(e){ return null; } }
function uNo(dia,mode){ var e=uEnt(dia,mode); return e?e.unitNo:""; }
function uNoOf(x){ return (x.dNo==null||x.dNo==="")?"":x.dNo; }
function r6(v){ return Math.round(v*1000000)/1000000; }
function dq(x,b){ var n=uNoOf(x); if(n==="") return b; try{ return iuFromBaseQty(x.dia,b,n); }catch(e){ return b; } }
function bq(x,d){ var n=uNoOf(x); if(n==="") return d; try{ return iuToBaseQty(x.dia,d,n); }catch(e){ return d; } }
function dc(x,b){ var n=uNoOf(x); if(n==="") return b; try{ return iuFromBaseCost(x.dia,b,n); }catch(e){ return b; } }
function bc(x,d){ var n=uNoOf(x); if(n==="") return d; try{ return iuToBaseCost(x.dia,d,n); }catch(e){ return d; } }

function varCell(x){ if(x.counted===""||x.counted==null) return ['—','']; var d=dq(x,(+x.counted)-(+x.sys)); return [fm(d,2),Math.abs(d)<0.0005?'':(d<0?'neg':'pos')]; }
function draftSum(){ var D=S.draft, n=0,df=0,v=0; D.lines.forEach(function(x){ if(x.counted==="") return; n++; var d=(+x.counted)-(+x.sys); if(Math.abs(d)>0.0005){df++; v+=d*(+x.avg||0);} }); return {n:n,df:df,v:v,t:D.lines.length}; }
function sumHtml(){ var q=draftSum(); return 'معدود <b>'+q.n+'</b> من '+q.t+' صنف · أصناف بها فرق <b>'+q.df+'</b> · قيمة الفروقات <b class="'+(q.v<0?'neg':q.v>0?'pos':'')+'">'+fm(q.v)+' '+esc(cur())+'</b>'; }
function countDraft(){
  var D=S.draft, rows="";
  D.lines.forEach(function(x,i){ var v=varCell(x);
    rows+='<tr class="ops-ln" data-s="'+at((x.name+" "+x.cat).toLowerCase())+'" data-z="'+(Math.abs(x.sys)<0.0005?1:0)+'" data-c="'+at(x.cat)+'"><td>'+esc(x.cat)+'</td><td><b>'+esc(x.name)+'</b></td><td>'+esc(x.unit||"")+'</td><td class="n">'+fm(dq(x,x.sys),2)+'</td><td class="n"><input class="cst" type="number" min="0" step="any" inputmode="decimal" value="'+at(x.aT)+'" oninput="opsCost('+i+',this)"></td><td class="n"><input class="cnt" type="number" min="0" step="any" inputmode="decimal" value="'+at(x.cT)+'" oninput="opsCnt('+i+',this)"></td><td class="n '+v[1]+'" id="opsVar'+i+'">'+v[0]+'</td></tr>'; });
  return '<div class="ops-card"><div class="ops-tools ops-noprint"><h3 style="margin:0">جرد '+esc(D.whName)+'</h3><div class="ops-sp"></div><button type="button" class="btn" onclick="opsCountSave()">💾 حفظ الجرد</button><button type="button" class="btn ghost" onclick="opsCountCancel()">إلغاء</button></div>'+
   '<div class="sub">الأرصدة الدفترية محسوبة حتى تاريخ <b dir="ltr" style="display:inline-block">'+esc(D.date)+'</b> (كل الأصناف). سعر التكلفة هو متوسط التكلفة الحالي وتقدر تعدّله؛ بيتحسب بيه الفرق والتسوية. اكتب الرصيد الفعلي بإيدك؛ الأصناف اللي تسيبها فاضية مش هتتحسب في الفروقات.</div>'+
   '<div class="ops-tools ops-noprint"><input type="search" placeholder="بحث عن صنف…" oninput="opsCntFilter()" id="opsCntQ"><label><input type="checkbox" id="opsCntZ" onchange="opsCntFilter()"> إخفاء الأرصدة الصفرية</label><button type="button" class="btn ghost" onclick="opsCntFill()">نسخ الدفتري للخانات الفاضية</button></div>'+
   '<div class="ops-sumbar" id="opsSum">'+sumHtml()+'</div><div class="ops-wrap"><table class="ops-tbl" id="opsCntTbl"><thead><tr><th>التصنيف</th><th>الصنف</th><th>الوحدة</th><th class="n">الرصيد الدفتري</th><th class="n">سعر التكلفة</th><th class="n">الرصيد الفعلي</th><th class="n">الفرق</th></tr></thead><tbody>'+rows+'</tbody></table></div><div class="ops-fg" style="margin-top:12px"><div class="f w"><label>ملاحظات</label><textarea rows="2" oninput="opsCntNote(this.value)">'+esc(D.note)+'</textarea></div></div></div>';
}
window.opsCntFilter=function(){ var q=(document.getElementById("opsCntQ").value||"").trim().toLowerCase(), z=document.getElementById("opsCntZ").checked, tb=document.getElementById("opsCntTbl"); if(!tb) return; var vis={};
  tb.querySelectorAll("tr.ops-ln").forEach(function(tr){ var ok=(!q||tr.dataset.s.indexOf(q)>=0)&&!(z&&tr.dataset.z==="1"&&!tr.querySelector("input").value); tr.style.display=ok?"":"none"; if(ok) vis[tr.dataset.c]=1; });
  tb.querySelectorAll("tr.ops-cat").forEach(function(tr){ var n=tr.nextElementSibling, any=false; while(n&&!n.classList.contains("ops-cat")){ if(n.style.display!=="none") any=true; n=n.nextElementSibling; } tr.style.display=any?"":"none"; }); };
window.opsCntFill=function(){ var D=S.draft, ins=document.querySelectorAll("#opsCntTbl input.cnt"), n=0; D.lines.forEach(function(x,i){ if(x.counted===""){ x.counted=x.sys; x.cT=String(r6(dq(x,x.sys))); if(ins[i]) ins[i].value=x.cT; var c=varCell(x), t=document.getElementById("opsVar"+i); if(t){t.textContent=c[0]; t.className="n "+c[1];} n++; } }); document.getElementById("opsSum").innerHTML=sumHtml(); toast("اتنسخ "+n+" صنف","ok"); };
window.opsCnt=function(i,el){ var x=S.draft.lines[i]; var v=el.value.trim(); x.cT=v; var n=Number(v); x.counted=(v===""||!isFinite(n)||n<0)?"":r6(bq(x,n)); var c=varCell(x), t=document.getElementById("opsVar"+i); if(t){t.textContent=c[0]; t.className="n "+c[1];} var sm=document.getElementById("opsSum"); if(sm) sm.innerHTML=sumHtml(); };
window.opsCost=function(i,el){ var x=S.draft.lines[i]; var v=el.value.trim(); x.aT=v; var n=Number(v); x.avg=(v===""||!isFinite(n)||n<0)?0:r6(bc(x,n)); var sm=document.getElementById("opsSum"); if(sm) sm.innerHTML=sumHtml(); };
window.opsCntNote=function(v){S.draft.note=v;};
window.opsCountCancel=async function(){ if(S.draft.lines.some(function(x){return x.counted!=="";})&&!await askConfirm("إلغاء الجرد بدون حفظ؟")) return; S.draft=null; renderStockControl(); };
window.opsCountSave=async function(){
  if(!can("stockControl","add")) return toast("ليس لديك صلاحية","err"); var D=S.draft; var done=D.lines.filter(function(x){return x.counted!=="";});
  if(!done.length) return toast("اكتب عدّ فعلي لصنف واحد على الأقل","err");
  var rec={unitMode:D.unitMode||"base",date:D.date,whId:D.whId,whName:D.whName,lines:done,note:D.note,by:D.by||me()};
  try{ await save("count",rec); toast("تم حفظ الجرد","ok"); S.draft=null; S.view=rec._id; renderStockControl(); }catch(e){ toast("تعذر الحفظ: "+(e.message||e),"err"); }
};
window.opsCountOpen=function(id){S.view=id;renderStockControl();};
window.opsCountDel=async function(id){ if(!can("stockControl","delete")) return toast("ليس لديك صلاحية","err"); var r=G("count").find(function(x){return x._id===id;}); if(!r||!await askConfirm("حذف الجرد؟")) return; try{ await del("count",r); toast("تم الحذف","ok"); renderStockControl(); }catch(e){ toast("تعذر الحذف: "+(e.message||e),"err"); } };
var CST={pending:['y','بانتظار الاعتماد'],approved:['g','معتمد'],rejected:['r','مرفوض']};
function stChip(c){var x=CST[c.status]; return x?'<span class="ops-chip '+x[0]+'">'+x[1]+'</span>':'<span class="ops-chip n">مسودة محفوظة</span>';}
function adjOf(c){return G("adj").find(function(a){return String(a.countId)===String(c._id);});}
window.opsCountSubmit=async function(id){ if(!can("stockControl","add")) return toast("ليس لديك صلاحية","err"); var c=G("count").find(function(x){return x._id===id;}); if(!c||(c.status&&c.status!=="rejected")) return;
  try{ await save("count",Object.assign({},c,{status:"pending",submittedBy:me(),submittedAt:new Date().toISOString()})); c.status="pending"; c.submittedBy=me(); toast("اتبعت للاعتماد","ok"); renderStockControl(); }catch(e){ toast("تعذر الحفظ: "+(e.message||e),"err"); } };
window.opsCountDecide=async function(id,ok){ if(!can("stockControl","approve")) return toast("الاعتماد للمدير بس","err"); var c=G("count").find(function(x){return x._id===id;}); if(!c||c.status!=="pending") return;
  var note=ok?"":(prompt("سبب الرفض؟")||""); if(!ok&&!note.trim()) return; if(ok&&!await askConfirm("تنفيذ التسوية؟ هيتسجل إدخال مخزني للزيادة وإخراج مخزني للعجز بسعر التكلفة المسجّل في السطر في تاريخ الجرد، ويتعمل قيد محاسبي (مخزون / فروق جرد).")) return;
  var P0=null; if(ok){ P0=await postPrecheck(c); if(P0.err) return toast("مش هينفع التنفيذ: "+P0.err,"err"); }
  try{ var n=Object.assign({},c,{status:ok?"approved":"rejected",decidedBy:me(),decidedAt:new Date().toISOString(),rejectNote:note});
    if(ok&&!adjOf(c)){ var lines=(c.lines||[]).map(function(x){var d=(+x.counted||0)-(+x.sys||0); return {key:x.key,name:x.name,unit:x.baseUnit||"",sys:x.sys,counted:x.counted,diff:Math.round(d*1000)/1000,avg:x.avg,value:Math.round(d*(+x.avg||0)*100)/100};}).filter(function(x){return Math.abs(x.diff)>0.0005;});
      var num="ADJ-"+(G("adj").length+1); await save("adj",{countId:c._id,no:num,date:iso(new Date()),whName:c.whName,whId:c.whId,lines:lines,approvedBy:me(),countDate:c.date,posted:false}); }
    await save("count",n); Object.assign(c,n);
    if(ok){ var a=adjOf(c); if(a&&!a.posted){ var pr=await postAdj(a,P0); toast(pr.ok?pr.msg:("تم الاعتماد وإصدار التسوية لكن الترحيل لم يتم: "+pr.msg),pr.ok?"ok":"err"); } else toast("تم الاعتماد","ok"); } else toast("تم الرفض","ok"); renderStockControl(); }catch(e){ toast("تعذر الحفظ: "+(e.message||e),"err"); } };
function adjPayload(a){ var wid=String(a.whId||""), wl=null; try{ wl=whLeafList().find(function(x){return String(x.id)===wid;}); }catch(e){}
  var lines=[]; (a.lines||[]).forEach(function(x){ if(Math.abs(+x.diff||0)<0.0005) return; var p=String(x.key||"").split("|"), dia=p[0]||"", ty=p[1]||"", f="";
    (inventoryRows||[]).forEach(function(r){ if(String(r.warehouse_id)===wid&&(r.diameter||"")===dia&&(r.item_type||"")===ty&&r.factory) f=r.factory; });
    var u=""; try{ u=iuBaseUnitName(dia)||""; }catch(e){}
    lines.push({diameter:dia,item_type:ty,factory:f,unit:u,diff:+x.diff,avg:+x.avg||0}); });
  return {date:String(a.countDate||"").slice(0,10),warehouse_id:wid,warehouse_code:String((wl&&wl.code)||""),warehouse_name:String(a.whName||(wl&&wl.name)||""),no:a.no,lines:lines}; }
var CFG_NAME="حساب فروق تسويات الجردية";
function cfgRec(){ var r=G("ccfg")[0]; return r&&r.accountId&&r.journalId?r:null; }
function cfgCard(){ if(!can("stockControl","approve")) return ""; var c=cfgRec();
  return '<div class="ops-card ops-noprint"><h3>إعداد القيد المحاسبي لتسوية الجرد</h3><div class="sub">القيد بيتعمل عند تنفيذ التسوية: حساب المخزون = الحساب المربوط بالمخزن في شجرة المخازن (مش بنخترع حساب)، والمقابل = «'+esc(CFG_NAME)+'». زيادة: مدين المخزون / دائن الفروق. عجز: العكس. بنفس سعر التكلفة في الصف.</div>'+
   (c?'<div class="ops-note" style="background:#f0fdf4;border-color:#bbf7d0;color:#166534">✔ '+esc(CFG_NAME)+': <b>'+esc(c.accountCode||"")+' — '+esc(c.accountName||"")+'</b> · اليومية: <b>'+esc(c.journalCode||"")+'</b></div>':'<div class="ops-note">⚠ لسه مش معدّ — لازم يتعمل مرة واحدة قبل أول تنفيذ تسوية.</div>')+
   '<div class="ops-tools"><button type="button" class="btn ghost" onclick="opsCfgOpen()">'+(c?'تغيير الإعداد':'إعداد الحساب واليومية')+'</button></div><div id="opsCfgBox"></div></div>'; }
window.opsCfgOpen=async function(){ var box=document.getElementById("opsCfgBox"); if(!box) return; box.innerHTML='<div class="ops-empty">جاري التحميل…</div>';
  try{ var a=await sb.from("gl_accounts").select("id,account_code,account_name,account_type,level_no,is_group,is_active").eq("is_group",true).order("account_code",{ascending:true}); if(a.error) throw a.error;
    var j=await sb.from("gl_journals").select("id,journal_code,journal_name,is_active").order("journal_code",{ascending:true}); if(j.error) throw j.error;
    var ac=(a.data||[]).filter(function(x){return x.is_active!==false&&Number(x.level_no)<6;}), jl=(j.data||[]).filter(function(x){return x.is_active!==false;});
    var c=cfgRec();
    box.innerHTML='<div class="ops-fg"><div class="f w"><label>الحساب الأب اللي هيتعمل تحته «'+esc(CFG_NAME)+'» (لو الحساب موجود بنفس الاسم تحته هيتستخدم)</label><select id="opsCfgParent"><option value="">— اختر —</option>'+ac.map(function(x){return '<option value="'+at(x.id)+'">'+esc(x.account_code+" — "+x.account_name)+'</option>';}).join("")+'</select></div><div class="f"><label>يومية القيد</label><select id="opsCfgJ"><option value="">— اختر —</option>'+jl.map(function(x){return '<option value="'+at(x.id)+'"'+(c&&String(c.journalId)===String(x.id)?' selected':'')+'>'+esc(x.journal_code+" — "+(x.journal_name||""))+'</option>';}).join("")+'</select></div></div><div class="ops-tools"><button type="button" class="btn" onclick="opsCfgSave()">حفظ الإعداد</button></div>'; }
  catch(e){ box.innerHTML='<div class="ops-err">'+esc((e&&e.message)||e)+'</div>'; } };
function nextChildCode(parent,sibs){ var pl=Number(parent.level_no); if(pl+1>6) throw new Error("لا يمكن تجاوز المستوى السادس"); var step=pl===5?1:Math.pow(10,12-2*pl), base=Number(parent.account_code); if(!Number.isSafeInteger(base)||!/^\d{12}$/.test(String(parent.account_code))) throw new Error("صيغة كود الحساب لا تسمح بالتوليد التلقائي");
  var n=0; sibs.forEach(function(x){ var d=Number(x.account_code)-base; if(d>0&&d%step===0) n=Math.max(n,d/step); }); var code=base+(n+1)*step; if(!Number.isSafeInteger(code)||String(code).length>12) throw new Error("تعذر توليد كود فرعي جديد"); return String(code).padStart(12,"0"); }
window.opsCfgSave=async function(){ if(!can("stockControl","approve")) return toast("للمدير بس","err");
  var pid=(document.getElementById("opsCfgParent")||{}).value, jid=(document.getElementById("opsCfgJ")||{}).value; if(!pid) return toast("اختر الحساب الأب","err"); if(!jid) return toast("اختر اليومية","err");
  try{ var pr=await sb.from("gl_accounts").select("*").eq("id",pid).single(); if(pr.error) throw pr.error; var parent=pr.data;
    var jr=await sb.from("gl_journals").select("id,journal_code,is_active").eq("id",jid).single(); if(jr.error) throw jr.error; if(!jr.data||jr.data.is_active===false) throw new Error("اليومية غير نشطة");
    var sb1=await sb.from("gl_accounts").select("*").eq("parent_id",parent.id); if(sb1.error) throw sb1.error; var sibs=sb1.data||[];
    var acc=sibs.filter(function(x){return String(x.account_name).trim()===CFG_NAME;})[0];
    if(!acc){ var code=nextChildCode(parent,sibs);
      var ins=await sb.from("gl_accounts").insert({account_code:code,account_name:CFG_NAME,account_type:parent.account_type,normal_balance:parent.normal_balance||(["asset","expense"].indexOf(parent.account_type)>=0?"debit":"credit"),level_no:Number(parent.level_no)+1,parent_id:parent.id,is_group:false,allow_posting:true,is_active:true,is_system:false}).select("*").single(); if(ins.error) throw ins.error; acc=ins.data; }
    var rec=G("ccfg")[0]||{}; Object.assign(rec,{accountId:acc.id,accountCode:acc.account_code,accountName:acc.account_name,journalId:jr.data.id,journalCode:jr.data.journal_code,setBy:me()});
    await save("ccfg",rec); toast("تم حفظ الإعداد","ok"); renderStockControl(); }
  catch(e){ toast("تعذر الحفظ: "+String((e&&e.message)||e),"err"); } };
async function glCheckAcc(id,label){ var r=await sb.from("gl_accounts").select("id,account_code,allow_posting,is_group,is_active").eq("id",id).maybeSingle(); if(r.error) throw r.error; var x=r.data; if(!x) return label+" غير موجود"; if(x.is_active===false||x.is_group||x.allow_posting===false) return label+" لا يقبل ترحيل قيود"; return ""; }
async function postPrecheck(c){ var cf=cfgRec(); if(!cf) return {err:"حساب «"+CFG_NAME+"» واليومية مش معدّين (من تبويب الجرد > إعداد القيد المحاسبي)"};
  var wh=(state.warehouses||[]).filter(function(x){return String(x.id)===String(c.whId);})[0]; if(!wh||!wh.accountId) return {err:"المخزن غير مربوط بحساب مخزون في شجرة المخازن"};
  try{ var e1=await glCheckAcc(wh.accountId,"حساب مخزون المخزن"); if(e1) return {err:e1}; var e2=await glCheckAcc(cf.accountId,CFG_NAME); if(e2) return {err:e2};
    var jr=await sb.from("gl_journals").select("id,journal_code,is_active").eq("id",cf.journalId).maybeSingle(); if(jr.error) throw jr.error; if(!jr.data||jr.data.is_active===false) return {err:"اليومية المعدّة غير موجودة أو غير نشطة"};
    var date=String(c.date).slice(0,10);
    var yr=await sb.from("gl_fiscal_years").select("*").eq("status","open").lte("start_date",date).gte("end_date",date); if(yr.error) throw yr.error; var y=(yr.data||[])[0]; if(!y) return {err:"لا توجد سنة مالية مفتوحة تغطي "+date};
    var pe=await sb.from("gl_periods").select("*").eq("status","open").lte("start_date",date).gte("end_date",date); if(pe.error) throw pe.error; var per=(pe.data||[]).filter(function(p){return p.fiscal_year_id===y.id;})[0]; if(!per) return {err:"لا توجد فترة مفتوحة تغطي "+date};
    return {cf:cf,wh:wh,y:y,per:per,date:date}; }
  catch(e){ return {err:String((e&&e.message)||e)}; } }
async function glEntryOne(a,dir,amount,P){ var cents=Math.round(amount*100); if(cents<=0) return null;
  var prefix=String(parseInt(P.date.slice(5,7),10)); var ne=await sb.from("gl_entries").select("entry_no").like("entry_no",prefix+"%"); if(ne.error) throw ne.error;
  var seqs=(ne.data||[]).map(function(r){return String(r.entry_no||"");}).filter(function(n){return /^\d+$/.test(n)&&n.length===prefix.length+4;}).map(function(n){return parseInt(n.slice(prefix.length),10);});
  var entryNo=prefix+String((seqs.length?Math.max.apply(null,seqs):0)+1).padStart(4,"0"), inv=P.wh.accountId, df=P.cf.accountId, v=cents/100;
  var title=dir==="in"?"زيادة جرد (إدخال)":"عجز جرد (إخراج)";
  var er=await sb.from("gl_entries").insert({entry_no:entryNo,journal_id:P.cf.journalId,fiscal_year_id:P.y.id,period_id:P.per.id,entry_date:P.date,document_date:P.date,description:"قيد تسوية جرد — "+title+" — "+a.whName+" — [مستند: "+a.no+(dir==="in"?"-IN":"-OUT")+"]",status:"draft",currency_code:"EGP",exchange_rate:1,total_debit:v,total_credit:v}).select("*").single(); if(er.error) throw er.error; var entry=er.data;
  try{ var lines=dir==="in"?[{account_id:inv,debit:v,credit:0,description:"زيادة جرد — "+a.no},{account_id:df,debit:0,credit:v,description:"فروق جرد — "+a.no}]:[{account_id:df,debit:v,credit:0,description:"فروق جرد — "+a.no},{account_id:inv,debit:0,credit:v,description:"عجز جرد — "+a.no}];
    var lr=await sb.from("gl_entry_lines").insert(lines.map(function(x,i){return Object.assign({entry_id:entry.id,line_no:i+1},x);})); if(lr.error) throw lr.error;
    var pr=await sb.rpc("gl_post_entry_authorized",{p_entry_id:entry.id}); if(pr.error) throw pr.error;
    try{ await sb.from("gl_posting_sources").insert({entry_id:entry.id,source_system:"تسوية الجرد",source_ref:a.no+(dir==="in"?"-IN":"-OUT")}); }catch(_){}
    return {id:entry.id,no:entryNo,amount:v}; }
  catch(e){ await glEntryUndo({id:entry.id}); throw e; } }
async function glEntryUndo(g){ try{ await sb.rpc("gl_unpost_entry_authorized",{p_entry_id:g.id}); }catch(_){} var l=await sb.from("gl_entry_lines").delete().eq("entry_id",g.id); if(l.error) throw l.error; var d=await sb.from("gl_entries").delete().eq("id",g.id).eq("status","draft"); if(d.error) throw d.error; }
function adjTot(a,dir){ var t=0; (a.lines||[]).forEach(function(x){ if(dir==="in"?x.diff>0:x.diff<0) t+=Math.abs(+x.value||0); }); return Math.round(t*100)/100; }

async function postAdj(a,P){
  var made=[], moved=false;
  try{ var c=G("count").filter(function(x){return String(x._id)===String(a.countId);})[0]||{whId:a.whId,date:a.countDate};
    P=P||await postPrecheck({whId:a.whId||c.whId,date:a.countDate||c.date}); if(P.err) return {ok:false,msg:P.err};
    var pl=adjPayload(a);
    if(pl.lines.some(function(l){return !l.unit;})) return {ok:false,msg:"وحدة الصنف الأساسية غير محددة لبعض الأصناف"};
    var d={};
    if(pl.lines.length){ var r=await sb.rpc("ops_count_post",{p_adj_id:a._id,p_payload:pl}); if(r.error) throw r.error; d=r.data||{}; moved=!d.already; }
    var gi=a.glIn, go=a.glOut;
    if(!gi){ var ti=adjTot(a,"in"); gi=await glEntryOne(a,"in",ti,P); if(gi) made.push(gi); }
    if(!go){ var to=adjTot(a,"out"); go=await glEntryOne(a,"out",to,P); if(go) made.push(go); }
    a.posted=true; a.postedAt=new Date().toISOString(); a.postedBy=me(); a.glIn=gi||null; a.glOut=go||null; await save("adj",a);
    try{ if(typeof inventoryLoad==="function") await inventoryLoad(); }catch(e){}
    return {ok:true,msg:pl.lines.length?(d.already?"الحركات مترحّلة قبل كده":"تم التنفيذ: حركة إدخال ("+(d.receipts||0)+" صنف) وحركة إخراج ("+(d.issues||0)+" صنف)"+(a.glIn||a.glOut?" + القيد المحاسبي":"")):"الجرد مطابق ومفيش حركات للترحيل"}; }
  catch(e){ for(var k=0;k<made.length;k++){ try{ await glEntryUndo(made[k]); }catch(_){} } if(moved){ try{ await sb.rpc("ops_count_unpost",{p_adj_id:a._id}); }catch(_){} } a.glIn=null; a.glOut=null; a.posted=false; return {ok:false,msg:String((e&&e.message)||e)+" — اتلغى أي ترحيل جزئي"}; } }
window.opsAdjPost=async function(id){ if(!can("stockControl","approve")) return toast("الترحيل للمدير بس","err"); var a=G("adj").find(function(x){return x._id===id;}); if(!a||a.posted) return; if(!await askConfirm("ترحيل حركات التسوية والقيد المحاسبي؟")) return;
  var pr=await postAdj(a); toast(pr.msg,pr.ok?"ok":"err"); renderStockControl(); };
window.opsAdjUnpost=async function(id){ if(!can("stockControl","approve")) return toast("إلغاء الترحيل للمدير بس","err"); var a=G("adj").find(function(x){return x._id===id;}); if(!a||!a.posted) return; if(!await askConfirm("إلغاء ترحيل التسوية؟ هتتمسح حركتا الإدخال والإخراج وهيتلغي القيد المحاسبي المرتبط.")) return;
  var gone=false; try{
    var r=await sb.rpc("ops_count_unpost",{p_adj_id:a._id}); if(r.error) throw r.error; gone=true;
    if(a.glIn){ await glEntryUndo(a.glIn); a.glIn=null; } if(a.glOut){ await glEntryUndo(a.glOut); a.glOut=null; }
    a.posted=false; a.postedAt=null; a.postedBy=null; a.unpostedBy=me(); await save("adj",a); try{ if(typeof inventoryLoad==="function") await inventoryLoad(); }catch(e){} toast("تم إلغاء الترحيل (المخزون والقيد)","ok"); }
  catch(e){ if(gone){ try{ var pl=adjPayload(a); await sb.rpc("ops_count_post",{p_adj_id:a._id,p_payload:pl}); }catch(_){} } toast("تعذر إلغاء الترحيل: "+String((e&&e.message)||e),"err"); } renderStockControl(); };
function adjSec(a,dir){ var isIn=dir==="in", tv=0, rows=(a.lines||[]).filter(function(x){return isIn?x.diff>0:x.diff<0;}).map(function(x){ var q=Math.abs(x.diff), v=Math.abs(+x.value||0); tv+=v; return '<tr><td><b>'+esc(x.name)+'</b>'+(x.unit?'<small>'+esc(x.unit)+' (أساسية)</small>':'')+'</td><td class="n">'+fm(x.sys,2)+'</td><td class="n">'+fm(x.counted,2)+'</td><td class="n '+(isIn?'pos':'neg')+'">'+fm(q,2)+'</td><td class="n">'+fm(x.avg,2)+'</td><td class="n">'+fm(v)+'</td></tr>'; }).join("");
  if(!rows) return ""; var g=isIn?a.glIn:a.glOut;
  return '<div class="ops-sec"><h4>'+(isIn?'📥 حركة إدخال (الزيادات)':'📤 حركة إخراج (العجز)')+' — رقم '+esc(a.no)+(isIn?'-IN':'-OUT')+'</h4><div class="sub">إجمالي القيمة: <b>'+fm(tv)+' '+esc(cur())+'</b>'+(g?' · قيد رقم <b>'+esc(g.no)+'</b>':'')+'</div><div class="ops-wrap"><table class="ops-tbl"><thead><tr><th>الصنف</th><th class="n">الدفتري</th><th class="n">الفعلي</th><th class="n">الكمية</th><th class="n">سعر التكلفة</th><th class="n">القيمة</th></tr></thead><tbody>'+rows+'</tbody></table></div></div>'; }
function adjHtml(a){ var tv=0; (a.lines||[]).forEach(function(x){tv+=(+x.value||0);}); var sec=adjSec(a,"in")+adjSec(a,"out");
  return '<div class="ops-card"><h3>📄 مستند تسوية جرد '+esc(a.no)+'</h3><div class="sub">'+esc(a.whName||"")+' · جرد '+esc(String(a.countDate||"").slice(0,10))+' · اعتمده: '+esc(a.approvedBy||"")+' · '+esc(String(a.date).slice(0,10))+' · صافي قيمة الفروقات: <b>'+fm(tv)+' '+esc(cur())+'</b></div>'+(sec||'<div class="ops-empty">لا توجد فروقات — الجرد مطابق</div>')+
   '<div class="ops-note">'+(a.posted?'✔ تم ترحيل حركتي الإدخال والإخراج على المخزون بتاريخ الجرد '+esc(String(a.countDate||"").slice(0,10))+(a.glIn||a.glOut?' وإنشاء القيد المحاسبي (مدين/دائن: حساب مخزون المخزن مقابل «'+esc(CFG_NAME)+'»).':'.'):'⚠ لم يتم ترحيل حركات هذا المستند بعد.')+'</div>'+
   '<div class="ops-tools ops-noprint">'+(a.posted?'<button type="button" class="btn ghost" onclick="inventoryTab=\'movements\';go(\'inventory\')">عرض في حركة الوارد والمنصرف</button>':'')+(can("stockControl","approve")?(a.posted?'<button type="button" class="btn ghost" onclick="opsAdjUnpost('+a._id+')">إلغاء الترحيل</button>':'<button type="button" class="btn" onclick="opsAdjPost('+a._id+')">ترحيل الحركات والقيد</button>'):'')+'</div></div>'; }
function countView(id){
  var c=G("count").find(function(x){return x._id===id;}); if(!c){S.view=null; return scCount();}
  var tv=0,n=0, rows=(c.lines||[]).map(function(x){var db=(+x.counted||0)-(+x.sys||0), d=dq(x,db), v=db*(+x.avg||0); if(Math.abs(db)>0.0005){n++; tv+=v;} return '<tr class="'+(Math.abs(db)>0.0005?'bad':'')+'"><td>'+esc(x.cat||"")+'</td><td><b>'+esc(x.name)+'</b></td><td>'+esc(x.unit||"")+'</td><td class="n">'+fm(dq(x,x.sys),2)+'</td><td class="n">'+fm(dc(x,x.avg),2)+'</td><td class="n">'+fm(dq(x,x.counted),2)+'</td><td class="n '+(d<0?'neg':d>0?'pos':'')+'">'+fm(d,2)+'</td><td class="n '+(v<0?'neg':v>0?'pos':'')+'">'+fm(v)+'</td></tr>';}).join("");
  return '<div class="ops-card"><div class="ops-tools ops-noprint"><button type="button" class="btn ghost" onclick="opsSTab(\'count\')">↩ قائمة الجرد</button><div class="ops-sp"></div>'+ctl(c)+'<button type="button" class="btn ghost" onclick="opsXlsCount('+id+')">⬇ Excel</button><button type="button" class="btn ghost" onclick="window.print()">🖨 طباعة</button></div><h3>جرد '+esc(c.whName||"")+' — '+esc(String(c.date).slice(0,10))+'</h3><div class="sub">أجراه: '+esc(c.by||"—")+' · أصناف بها فرق: '+n+' · قيمة الفرق: '+fm(tv)+' '+esc(cur())+(c.note?' · '+esc(c.note):'')+'</div><div class="ops-wrap"><table class="ops-tbl"><thead><tr><th>التصنيف</th><th>الصنف</th><th>الوحدة</th><th class="n">الدفتري</th><th class="n">سعر التكلفة</th><th class="n">الفعلي</th><th class="n">الفرق</th><th class="n">قيمة الفرق</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+(c.status==="rejected"?'<div class="ops-note">سبب الرفض: '+esc(c.rejectNote||"")+'</div>':'')+'</div>'+(adjOf(c)?adjHtml(adjOf(c)):'');
}
function ctl(c){ var h='<span>'+stChip(c)+'</span>'; if(!c.status||c.status==="rejected"){ if(can("stockControl","add")) h+=' <button type="button" class="btn" onclick="opsCountSubmit('+c._id+')">مراجعة التسوية</button>'; } else if(c.status==="pending"&&can("stockControl","approve")) h+=' <button type="button" class="btn" onclick="opsCountDecide('+c._id+',true)">✔ تنفيذ التسوية</button> <button type="button" class="btn ghost" onclick="opsCountDecide('+c._id+',false)">✖ رفض</button>'; return h; }
window.opsXlsCount=function(id){try{var c=G("count").find(function(x){return x._id===id;}); var a=[["التصنيف","الصنف","الوحدة","الدفتري","سعر التكلفة","الفعلي","الفرق","قيمة الفرق"]]; (c.lines||[]).forEach(function(x){var d=(+x.counted||0)-(+x.sys||0); a.push([x.cat||"",x.name,x.unit||"",dq(x,x.sys),dc(x,x.avg),dq(x,x.counted),Math.round(dq(x,d)*1000)/1000,Math.round(d*(+x.avg||0)*100)/100]);}); xls(a,"جرد","stock_count");}catch(e){toast("تعذر التصدير","err");}};
window.__opsH={css:css,esc:esc,at:at,fm:fm,cur:cur,kpi:kpi,tabsHtml:tabsHtml,load:load,save:save,del:del,G:G,xls:xls,iso:iso,days:days,expChip:expChip,me:me,errBox:errBox,OPS:OPS,openForm:openForm,closeForm:closeForm};
})();
