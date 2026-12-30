/* igBalSum — ملخص أرصدة البنوك / الخزن: شاشة وطباعة وPDF بتصميم جديد
   - كارت «الرصيد الختامي» بيكتب مدين/دائن كلمة ملونة (كان بيطلع كود HTML)
   - فلتر «من بنك / إلى بنك»، وإخفاء البنوك اللي مالهاش رصيد ولا حركة شغال من الأول
   - تنبيه «شيك مرتد محتاج إجراء» بقى يعدّ بس الشيك اللي كان اتحصّل فعلاً واترد من غير قيد عكسي
     (الشيكات المرتدة اللي ما اتحصلتش أصلاً ما دخلتش في رصيد البنك ومش محتاجة قيد عكسي)
   - طباعة A4 بلوجو الشركة + PDF نصي بخط Cairo + Excel
   الأرقام نفسها من treasuryStmtBuild (نفس كشف الحساب)، من غير أي كتابة في قاعدة البيانات */
(function(){
  if(typeof renderBalSummary!=="function"||typeof treasuryStmtBuild!=="function"||typeof balSumF!=="object")return;
  var esc=typeof escapeHtml==="function"?escapeHtml:function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
  var M=function(v){return treasuryStmtMoney(v)};
  var nat=function(v){return treasuryStmtNat(v)};
  var dmy=function(d){try{return bkDmy(d)}catch(e){return String(d||"")}};
  var EPS=.005;
  ["bank","safe"].forEach(function(k){var f=balSumF[k];if(f&&!f.__igbs){f.__igbs=1;f.hideZero=true;f.accFrom="";f.accTo=""}});
  var CACHE={},TOK={},LAST={};
  window.__igBalSumLast=LAST;

  /* ---------- تنبيه الشيكات المرتدة (مصحح) ---------- */
  if(typeof window.b2BankAlerts==="function"&&!window.b2BankAlerts.__igbs){
    var _al=window.b2BankAlerts;
    window.b2BankAlerts=function(){
      var out=[];try{out=_al.apply(this,arguments)||[]}catch(e){out=[]}
      out=out.filter(function(a){return !(a&&a.ico==="↩")});
      var bn=(state.treasuryEntries||[]).filter(function(e){return e&&e.method==="bank"&&String(e.status||"")==="returned"&&e.wasCollected===true&&!e.reversalId});
      if(bn.length){var v=0;bn.forEach(function(e){v+=Number(e.amount)||0});
        out.push({sev:"amber",ico:"↩",n:bn.length,title:"شيك مرتد اتحصّل قبل كده ومحتاج قيد عكسي",sub:"إجمالي "+M(v),go:"go('bankCheques')"})}
      return out};
    window.b2BankAlerts.__igbs=1}

  function kindTxt(kind){var b=kind==="bank";return{b:b,pl:b?"البنوك":"الخزن",one:b?"البنك":"الخزنة",ic:b?"🏦":"🗄",en:b?"BANK BALANCES SUMMARY":"CASH BALANCES SUMMARY"}}
  function plural(n,one,two,many){return n===1?one:n===2?two:(n===0||(n>2&&n<11)?many:one)}
  function selected(kind){
    var f=balSumF[kind],L=treasuryStmtList(kind);if(!L.length)return L;
    var a=f.accFrom||"",b=f.accTo||"";if(!a&&!b)return L;
    var i=a?L.findIndex(function(x){return String(x.code)===String(a)}):0,j=b?L.findIndex(function(x){return String(x.code)===String(b)}):L.length-1;
    if(i<0)i=0;if(j<0)j=L.length-1;if(i>j){var t=i;i=j;j=t}
    return L.slice(i,j+1)}
  function natPill(v,cls){var n=nat(v);if(n==="—")return'<span class="igbs-nat z">—</span>';return'<span class="igbs-nat '+(n==="دائن"?"cr":"dr")+(cls?" "+cls:"")+'">'+n+"</span>"}
  function sumRows(rows){return rows.reduce(function(t,r){t.o+=r.open;t.i+=r.incoming;t.u+=r.outgoing;t.c+=r.closing;t.pin+=r.pend.inN;t.piv+=r.pend.inV;t.pon+=r.pend.outN;t.pov+=r.pend.outV;
      if(r.glAvail){t.gb+=r.glBal;t.gu+=r.unposted;t.gv+=r.variance;t.gd+=gdiff(r);t.gn++}return t},{o:0,i:0,u:0,c:0,pin:0,piv:0,pon:0,pov:0,gb:0,gu:0,gv:0,gd:0,gn:0})}
  function gdiff(r){return r.glAvail?Math.round((r.closing-r.glBal)*100)/100:0}
  function groupsOf(kind,rows){
    if(kind!=="bank")return[{k:"",rows:rows}];
    var gs=[],by={};rows.forEach(function(r){var k="";try{k=igBankGroupName(r.item)}catch(e){k=""}k=k||r.item.name||r.item.code;if(!by[k]){by[k]={k:k,rows:[]};gs.push(by[k])}by[k].rows.push(r)});return gs}

  /* ---------- الشاشة ---------- */
  var CSS='<style id="igbs-css">'+
  '.igbs{--nv:#0f2a52;--gd:#c9971c;--ln:#e3e8ef;--mt:#64748b;font-variant-numeric:tabular-nums}'+
  '.igbs-hd{display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:linear-gradient(135deg,#0f2a52,#1b3c6e);border-bottom:3px solid #d4a017;border-radius:14px;padding:12px 16px;margin-bottom:10px;color:#fff}'+
  '.igbs-hd .t{display:flex;align-items:center;gap:12px;min-width:0;flex:1 1 320px}'+
  '.igbs-hd .ic{width:42px;height:42px;border-radius:12px;background:rgba(255,255,255,.1);border:1px solid rgba(240,193,75,.55);display:flex;align-items:center;justify-content:center;font-size:21px;flex:none}'+
  '.igbs-hd h2{margin:0;color:#f5c453;font-size:19px;font-weight:900;line-height:1.3}'+
  '.igbs-hd p{margin:2px 0 0;color:#cbd5e1;font-size:12px;font-weight:600;line-height:1.45}'+
  '.igbs-hd .a{display:flex;gap:6px;flex-wrap:wrap}'+
  '.igbs-hd .a button{height:34px;padding:0 13px;border-radius:9px;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.08);color:#fff;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;white-space:nowrap}'+
  '.igbs-hd .a button:hover{background:rgba(255,255,255,.18)}'+
  '.igbs-hd .a button.g{background:#f0c14b;border-color:#f0c14b;color:#0f2a52}'+
  '.igbs-flt{background:#fff;border:1px solid var(--ln);border-radius:14px;padding:10px 14px;margin-bottom:10px;box-shadow:0 1px 2px rgba(15,42,82,.04)}'+
  '.igbs-flt .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px 12px;align-items:end}'+
  '.igbs-flt .fld label{display:block;font-size:11.5px;font-weight:800;color:#475569;margin-bottom:3px}'+
  '.igbs-flt .fld .inp,.igbs-flt .fld select{width:100%;height:36px;border:1px solid #d5dbe4;border-radius:9px;padding:0 10px;font:inherit;font-size:13px;font-weight:700;background:#fff;color:#0f172a}'+
  '.igbs-flt .tg{display:flex;gap:8px;flex-wrap:wrap;margin-top:9px;padding-top:9px;border-top:1px dashed var(--ln)}'+
  '.igbs-flt .tg label{display:inline-flex;align-items:center;gap:7px;padding:6px 11px;border:1px solid #d5dbe4;border-radius:999px;font-size:12px;font-weight:800;color:#334155;cursor:pointer;background:#f8fafc;user-select:none}'+
  '.igbs-flt .tg label.on{background:#fff8e1;border-color:#e3c165;color:#7a5800}'+
  '.igbs-flt .tg input{width:15px;height:15px;margin:0;accent-color:#0f2a52}'+
  '.igbs-alr{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}'+
  '.igbs-alr button{border:1px solid #f1d48a;background:#fffbeb;color:#8a5a00;border-radius:10px;padding:7px 12px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer}'+
  '.igbs-alr button.red{border-color:#fecaca;background:#fef2f2;color:#b91c1c}'+
  '.igbs-k{display:grid;grid-template-columns:1.35fr repeat(4,1fr);gap:10px;margin-bottom:10px}'+
  '.igbs-k.s4{grid-template-columns:1.35fr repeat(3,1fr)}'+
  '.igbs-c{background:#fff;border:1px solid var(--ln);border-radius:14px;padding:11px 14px;min-width:0;position:relative;overflow:hidden}'+
  '.igbs-c:before{content:"";position:absolute;inset:0 0 auto 0;height:3px;background:var(--ac,#94a3b8)}'+
  '.igbs-c .l{font-size:12px;font-weight:800;color:#64748b;display:flex;align-items:center;gap:6px}'+
  '.igbs-c .v{font-size:19px;font-weight:900;color:#0f172a;margin-top:5px;direction:ltr;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
  '.igbs-c .s{font-size:11px;font-weight:700;color:#94a3b8;margin-top:3px}'+
  '.igbs-c.main{background:linear-gradient(135deg,#0f2a52,#1d4280);border-color:#0f2a52;color:#fff}'+
  '.igbs-c.main:before{background:#f0c14b}'+
  '.igbs-c.main .l{color:#cbd5e1}.igbs-c.main .v{color:#f5c453;font-size:23px}.igbs-c.main .s{color:#cbd5e1}'+
  '.igbs-c .v .igbs-nat{font-size:12px;vertical-align:middle;margin-left:6px}'+
  '.igbs-nat{display:inline-block;padding:1px 8px;border-radius:999px;font-size:10.5px;font-weight:900;line-height:1.6;direction:rtl}'+
  '.igbs-nat.dr{background:#e8f1ff;color:#1e40af}.igbs-nat.cr{background:#fde8e8;color:#b91c1c}.igbs-nat.z{color:#94a3b8;background:transparent;padding:0}'+
  '.igbs-c.main .igbs-nat.dr{background:rgba(255,255,255,.16);color:#fff}.igbs-c.main .igbs-nat.cr{background:#fecaca;color:#991b1b}'+
  '.igbs-tc{background:#fff;border:1px solid var(--ln);border-radius:14px;overflow:hidden}'+
  '.igbs-th{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 14px;border-bottom:1px solid var(--ln)}'+
  '.igbs-th h3{margin:0;font-size:15px;font-weight:900;color:#0f2a52}'+
  '.igbs-th .cnt{font-size:12px;font-weight:700;color:#64748b}'+
  '.igbs-th .sp{flex:1}'+
  '.igbs-ok{font-size:11.5px;font-weight:800;padding:3px 10px;border-radius:999px;background:#ecfdf5;color:#047857;border:1px solid #a7f3d0}'+
  '.igbs-ok.bad{background:#fff7ed;color:#b45309;border-color:#fed7aa;cursor:pointer}'+
  '.igbs-tw{overflow-x:auto;-webkit-overflow-scrolling:touch}'+
  'table.igbs-t{width:100%;min-width:860px;border-collapse:separate;border-spacing:0;font-size:13px}'+
  'table.igbs-t th{background:#f1f4f9;color:#0f2a52;font-weight:900;font-size:12px;padding:9px 10px;text-align:center;border-bottom:2px solid #d4a017;white-space:nowrap;position:static}'+
  'table.igbs-t th.nm{text-align:right}'+
  'table.igbs-t td{padding:8px 10px;border-bottom:1px solid #eef1f6;text-align:center;font-weight:700;color:#1e293b;white-space:nowrap;background:#fff}'+
  'table.igbs-t td.n{direction:ltr;font-weight:800}'+
  'table.igbs-t td.nm{text-align:right;white-space:normal;min-width:170px;font-weight:800;color:#0f172a}'+
  'table.igbs-t td.cd{color:#64748b;font-weight:700}'+
  'table.igbs-t td.no{color:#94a3b8;width:34px}'+
  'table.igbs-t td.in{color:#15803d}table.igbs-t td.out{color:#b91c1c}'+
  'table.igbs-t td.bal{font-weight:900;color:#0f172a;background:#fffbf0}'+
  'table.igbs-t td.bal .igbs-nat{margin-left:6px}'+
  'table.igbs-t td.mz{color:#cbd5e1}'+
  'table.igbs-t tbody tr:hover td{background:#f8fafc}table.igbs-t tbody tr:hover td.bal{background:#fff5dc}'+
  'table.igbs-t tr.gh td{background:#f6f8fb;color:#0f2a52;font-weight:900;text-align:right;font-size:12.5px;padding:7px 12px;border-bottom:1px solid #e3e8ef}'+
  'table.igbs-t tr.gh td small{color:#64748b;font-weight:700;margin-right:6px}'+
  'table.igbs-t tr.gt td{background:#fbfcfe;font-weight:900;border-bottom:1px solid #d5dbe4;color:#0f2a52}'+
  'table.igbs-t tr.gt td.bal{background:#fff3d1}'+
  'table.igbs-t tr.rw{cursor:pointer}'+
  'table.igbs-t tfoot td{background:#0f2a52;color:#fff;font-weight:900;padding:10px;border:0;white-space:nowrap;direction:ltr}'+
  'table.igbs-t tfoot td.nm{direction:rtl;text-align:right;color:#f5c453}'+
  'table.igbs-t tfoot td.bal{background:#163566;color:#f5c453}'+
  'table.igbs-t tfoot .igbs-nat.dr{background:rgba(255,255,255,.16);color:#fff}table.igbs-t tfoot .igbs-nat.cr{background:#fecaca;color:#991b1b}'+
  'table.igbs-t td.pc small{color:#94a3b8;font-weight:700;margin-left:5px;font-size:10.5px}'+
  'table.igbs-t th.gl,table.igbs-t td.gl{background:#f8fbff}table.igbs-t th.gl{color:#334155}'+
  '.igbs-nt{margin-top:9px;font-size:11.5px;line-height:1.7;color:#64748b;font-weight:600}'+
  '.igbs-empty{padding:34px 10px;text-align:center;color:#64748b;font-weight:800}'+
  '@media(max-width:1100px){.igbs-k,.igbs-k.s4{grid-template-columns:repeat(2,1fr)}.igbs-c.main{grid-column:1/-1}}'+
  '@media(max-width:760px){'+
   '.igbs-hd p{display:none}.igbs-hd{padding:10px 12px;border-radius:12px;gap:8px}.igbs-hd .t{flex-basis:100%}.igbs-hd .ic{width:34px;height:34px;font-size:17px;border-radius:10px}.igbs-hd h2{font-size:16px}.igbs-hd p{font-size:11px}'+
   '.igbs-hd .a{width:100%;display:grid;grid-template-columns:repeat(3,1fr)}.igbs-hd .a button{height:32px;padding:0 6px;font-size:11.5px}'+
   '.igbs-flt{padding:9px 10px}.igbs-flt .g{grid-template-columns:1fr 1fr;gap:7px}.igbs-flt .g>.ig-dp{grid-column:1/-1}'+
   '.igbs-flt .fld .inp,.igbs-flt .fld select{height:34px;font-size:12px;padding:0 6px}.igbs-flt .tg label{font-size:11px;padding:5px 9px}'+
   '.igbs-k,.igbs-k.s4{gap:7px}.igbs-c{padding:9px 10px;border-radius:12px}.igbs-c .l{font-size:10.5px}.igbs-c .v{font-size:15px}.igbs-c.main .v{font-size:19px}.igbs-c .s{font-size:10px}'+
   'table.igbs-t{font-size:12px}table.igbs-t th{font-size:11px;padding:7px 8px}table.igbs-t td{padding:7px 8px}'+
  '}'+
  '</style>';

  window.viewBalSummary=function(kind){
    var f=balSumF[kind],K=kindTxt(kind),L=treasuryStmtList(kind);delete CACHE[kind];
    var opt=function(sel,ph){return'<option value="">'+ph+"</option>"+L.map(function(x){return'<option value="'+esc(x.code)+'"'+(String(sel)===String(x.code)?" selected":"")+">"+esc(x.code)+" — "+esc(x.name)+"</option>"}).join("")};
    var tg=function(key,txt){return'<label class="'+(f[key]?"on":"")+'"><input type="checkbox" '+(f[key]?"checked":"")+' onchange="balSumF[\''+kind+"']."+key+"=this.checked;this.parentNode.classList.toggle('on',this.checked);renderBalSummary('"+kind+"')\"> "+txt+"</label>"};
    return CSS+'<div class="igbs" dir="rtl">'+
      '<div class="igbs-hd"><div class="t"><span class="ic">'+K.ic+'</span><div><h2 style="display:block!important;color:#f5c453!important">ملخص أرصدة '+K.pl+'</h2><p>'+(K.b?"رصيد كل بنك ووارده ومنصرفه في الفترة والشيكات تحت التحصيل":"رصيد كل خزنة ووارده ومنصرفه في الفترة")+" — نفس حساب كشف الحساب</p></div></div>"+
        '<div class="a"><button type="button" onclick="renderBalSummary(\''+kind+"',true)\">↻ تحديث</button>"+
        '<button type="button" class="g" onclick="balSumAction(\''+kind+"','print')\">🖨 طباعة / PDF</button>"+
        '<button type="button" onclick="balSumAction(\''+kind+"','excel')\">⬇ Excel</button></div></div>"+
      '<div class="igbs-flt"><div class="g">'+
        '<div class="fld"><label>من تاريخ</label><input class="inp" type="date" id="balFrom" value="'+esc(f.from||"")+'" onchange="balSumF[\''+kind+"'].from=this.value;renderBalSummary('"+kind+"')\"></div>"+
        '<div class="fld"><label>إلى تاريخ</label><input class="inp" type="date" id="balTo" value="'+esc(f.to||"")+'" onchange="balSumF[\''+kind+"'].to=this.value;renderBalSummary('"+kind+"')\"></div>"+
        '<div class="fld"><label>من '+(K.b?"بنك":"خزنة")+'</label><select id="balAccFrom" onchange="balSumF[\''+kind+"'].accFrom=this.value;renderBalSummary('"+kind+"')\">"+opt(f.accFrom,K.b?"أول بنك":"أول خزنة")+"</select></div>"+
        '<div class="fld"><label>إلى '+(K.b?"بنك":"خزنة")+'</label><select id="balAccTo" onchange="balSumF[\''+kind+"'].accTo=this.value;renderBalSummary('"+kind+"')\">"+opt(f.accTo,K.b?"آخر بنك":"آخر خزنة")+"</select></div>"+
      '</div><div class="tg">'+tg("hideZero","إخفاء "+K.pl+" اللي مالهاش رصيد ولا حركة")+tg("gl","مقارنة بالأستاذ العام")+"</div></div>"+
      '<div id="balSumAlerts"></div><div id="balSumResults"><div class="igbs-empty">جاري الحساب…</div></div></div>'};

  function tableHtml(kind,rows,T,f,mode){
    /* mode: screen | print */
    var K=kindTxt(kind),isB=K.b,pI=isB&&!!T.pin,pO=isB&&!!T.pon,gl=!!f.gl,scr=mode==="screen";
    var bal=function(v,extra){return'<td class="n bal'+(extra||"")+'">'+(Math.abs(v)<EPS?'<span class="mz">0.00</span>':M(Math.abs(v))+" "+natPill(v))+"</td>"};
    var num=function(v,c){return'<td class="n '+c+(Math.abs(v)<EPS?" mz":"")+'">'+M(v)+"</td>"};
    var pc=function(n,v){return n?'<td class="n pc">'+M(v)+"<small>("+n+")</small></td>":'<td class="mz">—</td>'};
    var glc=function(r){if(!r.glAvail)return'<td class="gl mz" colspan="4" style="white-space:normal!important;text-align:center!important">مش مربوط بحساب في الأستاذ العام</td>';var d=gdiff(r);
      return'<td class="n gl">'+M(r.glBal)+'</td><td class="n gl'+(Math.abs(r.unposted)<EPS?" mz":"")+'">'+M(r.unposted)+'</td><td class="n gl" style="color:'+(Math.abs(r.variance)<.01?"#15803d":"#b91c1c")+'">'+M(r.variance)+'</td><td class="n gl" style="font-weight:900;color:'+(Math.abs(d)<.01?"#15803d":"#b45309")+'">'+M(d)+"</td>"};
    var cols=7+(pI?1:0)+(pO?1:0)+(gl?4:0);
    var row=function(r,i){return'<tr class="rw"'+(scr?' title="فتح كشف الحساب" onclick="igBalSumOpen(\''+kind+"','"+esc(String(r.item.code).replace(/'/g,""))+"')\"":"")+'><td class="no">'+(i+1)+'</td><td class="cd">'+esc(r.item.code)+'</td><td class="nm">'+esc(r.item.name)+"</td>"+bal(r.open)+num(r.incoming,"in")+num(r.outgoing,"out")+bal(r.closing)+(pI?pc(r.pend.inN,r.pend.inV):"")+(pO?pc(r.pend.outN,r.pend.outV):"")+(gl?glc(r):"")+"</tr>"};
    var glSum=function(S){return S.gn?'<td class="n gl">'+M(S.gb)+'</td><td class="n gl">'+M(S.gu)+'</td><td class="n gl">'+M(S.gv)+'</td><td class="n gl">'+M(S.gd)+"</td>":'<td class="gl" colspan="4"></td>'};
    var gs=groupsOf(kind,rows),n=0,body="";
    gs.forEach(function(g){
      var multi=g.rows.length>1&&gs.length>1;
      if(multi)body+='<tr class="gh"><td colspan="'+cols+'" style="text-align:right!important;padding:7px 12px!important;height:auto!important;background:#f6f8fb!important;color:#0f2a52!important;font-weight:900!important;font-size:12.5px!important">'+esc(g.k)+"<small> · "+g.rows.length+" حسابات</small></td></tr>";
      body+=g.rows.map(function(r){return row(r,n++)}).join("");
      if(multi){var S=sumRows(g.rows);body+='<tr class="gt"><td colspan="3" class="nm">إجمالي '+esc(g.k)+"</td>"+bal(S.o)+num(S.i,"in")+num(S.u,"out")+bal(S.c)+(pI?pc(S.pin,S.piv):"")+(pO?pc(S.pon,S.pov):"")+(gl?glSum(S):"")+"</tr>"}});
    if(!rows.length)body='<tr><td colspan="'+cols+'" class="mz" style="padding:22px;white-space:normal">'+(f.hideZero?"كل "+K.pl+" المختارة مالهاش رصيد ولا حركة في الفترة دي — شيل علامة «إخفاء» عشان تظهر":"مفيش "+K.pl+" بالفلتر ده")+"</td></tr>";
    var th='<thead><tr><th>م</th><th>الكود</th><th class="nm">'+K.one+"</th><th>أول المدة</th><th>وارد</th><th>منصرف</th><th>الرصيد الختامي</th>"+(pI?"<th>شيكات تحت التحصيل</th>":"")+(pO?"<th>شيكات دفع معلّقة</th>":"")+(gl?'<th class="gl">رصيد الأستاذ العام</th><th class="gl">حركات غير مرحّلة</th><th class="gl">فروق الترحيل</th><th class="gl">الفرق عن الأستاذ</th>':"")+"</tr></thead>";
    var ng=gs.length;
    var lblT=isB?"الإجمالي ("+ng+" "+plural(ng,"بنك","بنكين","بنوك")+" · "+rows.length+" "+plural(rows.length,"حساب","حسابين","حسابات")+")":"الإجمالي ("+rows.length+" "+plural(rows.length,"خزنة","خزنتين","خزن")+")";
    var foot=rows.length?'<tfoot><tr><td colspan="3" class="nm">'+lblT+"</td>"+bal(T.o)+'<td class="n">'+M(T.i)+'</td><td class="n">'+M(T.u)+"</td>"+bal(T.c)+(pI?'<td class="n">'+M(T.piv)+" ("+T.pin+")</td>":"")+(pO?'<td class="n">'+M(T.pov)+" ("+T.pon+")</td>":"")+(gl?(T.gn?'<td class="n">'+M(T.gb)+'</td><td class="n">'+M(T.gu)+'</td><td class="n">'+M(T.gv)+'</td><td class="n">'+M(T.gd)+"</td>":'<td colspan="4"></td>'):"")+"</tr></tfoot>":"";
    return'<table class="igbs-t" data-igmx-off="1" data-no-resize="1">'+th+"<tbody>"+body+"</tbody>"+foot+"</table>"}

  function kpis(kind,T,f){
    var K=kindTxt(kind),out=[];
    out.push({main:1,l:"الرصيد الختامي",v:M(Math.abs(T.c)),nat:T.c,s:"في "+(f.to?dmy(f.to):"آخر حركة"),ac:"#f0c14b"});
    out.push({l:"أول المدة",v:M(Math.abs(T.o)),nat:T.o,s:"في "+(f.from?dmy(f.from):"البداية"),ac:"#1e40af"});
    out.push({l:"وارد الفترة",v:M(T.i),s:"داخل "+K.pl,ac:"#15803d",col:"#15803d"});
    out.push({l:"منصرف الفترة",v:M(T.u),s:"خارج من "+K.pl,ac:"#b91c1c",col:"#b91c1c"});
    if(K.b){var any=T.pin||T.pon;
      out.push({l:"شيكات تحت التحصيل",v:any?M(T.piv):"لا يوجد",s:any?(T.pin+" شيك تحصيل"+(T.pon?" · "+T.pon+" شيك دفع بـ "+M(T.pov):"")):"مش داخلة في الرصيد لحد ما تتحصّل",ac:"#b45309",col:any?"#8a5a00":"#94a3b8"})}
    return out}

  window.igBalSumOpen=function(kind,code){
    try{var f=treasuryStmtFilters&&treasuryStmtFilters[kind];if(f){f.accFrom=code;f.accTo=code;if(balSumF[kind].from)f.from=balSumF[kind].from;if(balSumF[kind].to)f.to=balSumF[kind].to}}catch(e){}
    try{go(kind==="bank"?"bankStatement":"safeStatement")}catch(e){}};

  window.renderBalSummary=async function(kind,force){
    var el=document.getElementById("balSumResults");if(!el)return;
    var f=balSumF[kind],K=kindTxt(kind),items=selected(kind);
    if(!treasuryStmtList(kind).length){delete balSumCache[kind];el.innerHTML='<div class="igbs-empty">مفيش '+K.pl+" متسجلة</div>";return}
    if(f.from&&f.to&&f.from>f.to){el.innerHTML='<div class="igbs-empty">راجع تاريخ البداية والنهاية</div>';return}
    var key=(f.from||"")+"|"+(f.to||"");if(force)delete CACHE[kind];
    var tok=TOK[kind]=(TOK[kind]||0)+1;
    try{
      var C=CACHE[kind];if(!C||C.key!==key)C=CACHE[kind]={key:key,by:{}};
      var need=items.filter(function(it){return !C.by[String(it.code)]});
      if(need.length)el.innerHTML='<div class="igbs-empty">جاري حساب الأرصدة من الأستاذ العام والحركات…</div>';
      for(var q=0;q<need.length;q++){var it=need[q];var r=await treasuryStmtBuild(kind,it,{from:f.from,to:f.to,q:"",direction:"all"});if(tok!==TOK[kind])return;r.pend=balSumPending(kind,it.code);C.by[String(it.code)]=r}
      if(tok!==TOK[kind])return;
      var res=items.map(function(it){return C.by[String(it.code)]}).filter(Boolean);
      var rows=f.hideZero?res.filter(function(r){return Math.abs(r.open)>=EPS||r.incoming>=EPS||r.outgoing>=EPS||Math.abs(r.closing)>=EPS||r.pend.inN||r.pend.outN}):res;
      var T=sumRows(rows),cur=state.settings&&state.settings.currency||"ج.م";
      var kp=kpis(kind,T,f);
      var cards='<div class="igbs-k'+(K.b?"":" s4")+'">'+kp.map(function(k){return'<div class="igbs-c'+(k.main?" main":"")+'" style="--ac:'+k.ac+'"><div class="l">'+esc(k.l)+'</div><div class="v"'+(k.col?' style="color:'+k.col+'"':"")+">"+esc(k.v)+(k.nat!=null&&Math.abs(k.nat)>=EPS?" "+natPill(k.nat):"")+'</div><div class="s">'+esc(k.s)+"</div></div>"}).join("")+"</div>";
      var glRows=rows.filter(function(r){return r.glAvail}),glBad=glRows.filter(function(r){return Math.abs(gdiff(r))>=.01});
      var badge=glRows.length?(glBad.length?'<span class="igbs-ok bad" onclick="balSumF[\''+kind+"'].gl=true;go(currentPage)\">فرق عن الأستاذ العام في "+glBad.length+" — اضغط للمقارنة</span>":'<span class="igbs-ok">✓ مطابق للأستاذ العام</span>'):"";
      var ng=groupsOf(kind,rows).length;
      var cnt=K.b?ng+" "+plural(ng,"بنك","بنكين","بنوك")+" · "+rows.length+" "+plural(rows.length,"حساب","حسابين","حسابات"):rows.length+" "+plural(rows.length,"خزنة","خزنتين","خزن");
      var hidden=res.length-rows.length;
      var alr="";
      if(K.b&&typeof window.b2BankAlerts==="function"){var al=[];try{al=window.b2BankAlerts()||[]}catch(e){al=[]}
        if(al.length)alr='<div class="igbs-alr">'+al.map(function(a){return'<button type="button" class="'+(a.sev==="red"?"red":"")+'" onclick="'+esc(a.go)+'">'+a.ico+" "+esc(a.title)+": <b>"+a.n+"</b> — "+esc(a.sub)+"</button>"}).join("")+"</div>"}
      var ae=document.getElementById("balSumAlerts");if(ae)ae.innerHTML=alr;
      el.innerHTML=cards+'<div class="igbs-tc"><div class="igbs-th"><h3>أرصدة '+K.pl+'</h3><span class="cnt">'+cnt+" · "+esc(cur)+(hidden?" · مخفي "+hidden+" من غير رصيد ولا حركة":"")+'</span><span class="sp"></span>'+badge+'</div><div class="igbs-tw">'+tableHtml(kind,rows,T,f,"screen")+"</div></div>"+
        '<div class="igbs-nt">'+(f.gl?"الفرق عن الأستاذ = الرصيد هنا − رصيد الأستاذ العام = حركات لسه ما اترحّلتش + فروق الترحيل (والمطلوب فروق الترحيل صفر).<br>":"")+"الرصيد الختامي = أول المدة + الوارد − المنصرف، بنفس حساب كشف الحساب. أول المدة من الأستاذ العام + الحركات اللي ما اترحّلتش قبل الفترة."+(K.b?" الشيكات تحت التحصيل مش داخلة في الرصيد لحد ما تتحصّل. اضغط على أي سطر يفتح كشف حسابه.":" اضغط على أي سطر يفتح كشف حسابه.")+"</div>";
      LAST[kind]={rows:rows,T:T,f:Object.assign({},f),kp:kp,cnt:cnt,cur:cur,items:items,all:treasuryStmtList(kind)};
      balSumCache[kind]={html:"",title:"ملخص أرصدة "+K.pl,rows:rows.length};
    }catch(err){el.innerHTML='<div class="igbs-empty">تعذر تجهيز الملخص: '+esc(err&&err.message||err)+'<br><button class="btn" onclick="renderBalSummary(\''+kind+"',true)\">إعادة المحاولة</button></div>"}};

  /* ---------- الطباعة / PDF / Excel ---------- */
  function logoSrc(){try{if(typeof window.coLogoCur==="function"){var a=window.coLogoCur();if(a)return a}}catch(e){}try{if(typeof glAcLogoSrc==="function"){var b=glAcLogoSrc();if(b)return b}}catch(e){}try{var im=document.querySelector("aside .brand img");if(im&&im.src)return im.src}catch(e){}return""}
  function coName(){try{return glCurrentCompanyName()||""}catch(e){return""}}
  var FONT=null;function fontCss(){if(FONT!==null)return FONT;var out=[];try{Array.prototype.forEach.call(document.styleSheets,function(sh){var rs;try{rs=sh.cssRules}catch(e){return}if(!rs)return;Array.prototype.forEach.call(rs,function(r){if(r.type===5&&/CairoEmb/.test(r.cssText.slice(0,160)))out.push(r.cssText)})})}catch(e){}FONT=out.join("\n");return FONT}
  function chips(kind,D){var K=kindTxt(kind),f=D.f,c=["الفترة: من "+(f.from?dmy(f.from):"البداية")+" إلى "+(f.to?dmy(f.to):"النهاية")];
    if(f.accFrom||f.accTo){var a=D.items[0],b=D.items[D.items.length-1];c.push(K.one+": من "+(a?a.code:"")+" إلى "+(b?b.code:""))}else c.push("كل "+K.pl);
    c.push(D.cnt);c.push("العملة: "+D.cur);return c}
  function printDoc(kind,D){
    var K=kindTxt(kind),lg=logoSrc(),co=coName(),now=new Date(),pd=dmy(now.toISOString().slice(0,10))+" "+String(now.getHours()).padStart(2,"0")+":"+String(now.getMinutes()).padStart(2,"0");
    var land=!!D.f.gl;
    var css=fontCss()+"\n"+
    "@page{size:A4 "+(land?"landscape":"portrait")+";margin:9mm 8mm 11mm}"+
    "*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}"+
    "body{margin:0;font-family:CairoEmb,Cairo,'Readex Pro',Tahoma,Arial,sans-serif;color:#0f172a;background:#eef1f5;direction:rtl}"+
    ".pg{background:#fff;max-width:"+(land?"297mm":"210mm")+";margin:12px auto;padding:9mm 8mm;box-shadow:0 2px 14px rgba(15,42,82,.12)}"+
    ".hd{display:flex;align-items:center;justify-content:space-between;gap:12px;background:#0f2a52;border-bottom:3px solid #d4a017;border-radius:10px;padding:10px 14px;color:#fff}"+
    ".hd .r{display:flex;align-items:center;gap:12px}.lg{width:17mm;height:17mm;border-radius:50%;background:#fff;border:2px solid #d4a017;display:flex;align-items:center;justify-content:center;overflow:hidden;flex:none}.lg img{max-width:86%;max-height:86%;object-fit:contain}"+
    ".hd h1{margin:0;color:#f5c453;font-size:19px;font-weight:900}.hd .en{color:#cbd5e1;font-size:9px;letter-spacing:2.4px;font-weight:700;margin-top:2px}"+
    ".hd .l{text-align:left;font-size:10px;color:#cbd5e1;line-height:1.6}.hd .l b{display:block;color:#f5c453;font-size:12.5px;font-weight:900}"+
    ".ch{display:flex;flex-wrap:wrap;gap:5px;justify-content:center;margin:8px 0}.ch span{background:#fff8e1;border:1px solid #f1d48a;color:#7a5800;border-radius:999px;padding:2px 10px;font-size:10px;font-weight:800}"+
    ".kp{display:grid;grid-template-columns:1.3fr repeat("+(D.kp.length-1)+",1fr);gap:6px;margin:6px 0 9px}"+
    ".kp div{border:1px solid #e3e8ef;border-top:3px solid var(--a);border-radius:8px;padding:6px 8px}.kp .m{background:#0f2a52;border-color:#0f2a52;border-top-color:#f0c14b}"+
    ".kp i{display:block;font-style:normal;font-size:9.5px;font-weight:800;color:#64748b}.kp b{display:block;font-size:13px;font-weight:900;margin-top:2px;direction:ltr;text-align:right}.kp s{display:block;text-decoration:none;font-size:8.5px;color:#94a3b8;font-weight:700;margin-top:1px}"+
    ".kp .m i,.kp .m s{color:#cbd5e1}.kp .m b{color:#f5c453;font-size:15px}"+
    ".igbs-nat{display:inline-block;padding:0 6px;border-radius:999px;font-size:8.5px;font-weight:900;direction:rtl;margin-left:4px}.igbs-nat.dr{background:#e8f1ff;color:#1e40af}.igbs-nat.cr{background:#fde8e8;color:#b91c1c}.igbs-nat.z{color:#94a3b8}"+
    ".kp .m .igbs-nat.dr{background:rgba(255,255,255,.18);color:#fff}"+
    "table{width:100%;border-collapse:collapse;font-size:"+(land?"9.5":"10.5")+"px}thead{display:table-header-group}tfoot{display:table-row-group}tr{page-break-inside:avoid;break-inside:avoid}"+
    "th{background:#0f2a52;color:#fff;font-weight:900;padding:6px 5px;border:1px solid #0f2a52;white-space:nowrap}th.nm{text-align:right}th.gl{background:#334155;border-color:#334155}"+
    "td{border:1px solid #e3e8ef;padding:5px;text-align:center;font-weight:700;white-space:nowrap}td.n{direction:ltr;font-weight:800}td.nm{text-align:right;white-space:normal;font-weight:800}td.cd,td.no{color:#64748b}"+
    "td.in{color:#15803d}td.out{color:#b91c1c}td.bal{background:#fffbf0;font-weight:900}td.mz,.mz{color:#b6c0cc}tbody tr:nth-child(even) td{background:#fafbfd}tbody tr:nth-child(even) td.bal{background:#fff6e0}"+
    "tr.gh td{background:#f1f4f9!important;color:#0f2a52;font-weight:900;text-align:right}tr.gh td small{color:#64748b;margin-right:6px}tr.gt td{background:#f6f8fb!important;font-weight:900}"+
    "tfoot td{background:#0f2a52!important;color:#fff;font-weight:900;border-color:#0f2a52}tfoot td.nm{color:#f5c453}tfoot td.bal{background:#163566!important;color:#f5c453}tfoot .igbs-nat.dr{background:rgba(255,255,255,.18);color:#fff}td.pc small{color:#94a3b8;margin-left:4px}"+
    ".nt{margin-top:8px;font-size:9px;color:#64748b;line-height:1.65;font-weight:600}"+
    ".sg{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:20px;text-align:center;font-size:10px;font-weight:800;color:#334155}.sg div{border-top:1px solid #94a3b8;padding-top:5px}"+
    ".ft{margin-top:12px;display:flex;justify-content:space-between;font-size:8.5px;color:#94a3b8;border-top:1px dashed #e3e8ef;padding-top:5px}"+
    "@media print{body{background:#fff}.pg{margin:0;max-width:none;padding:0;box-shadow:none}}";
    var kp=D.kp.map(function(k){return'<div class="'+(k.main?"m":"")+'" style="--a:'+k.ac+'"><i>'+esc(k.l)+"</i><b"+(k.col&&!k.main?' style="color:'+k.col+'"':"")+">"+esc(k.v)+(k.nat!=null&&Math.abs(k.nat)>=EPS?" "+natPill(k.nat):"")+"</b><s>"+esc(k.s)+"</s></div>"}).join("");
    return'<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>ملخص أرصدة '+K.pl+"</title><style>"+css+"</style></head><body><div class=\"pg\">"+
      '<div class="hd"><div class="r">'+(lg?'<div class="lg"><img src="'+esc(lg)+'" alt=""></div>':"")+"<div><h1>ملخص أرصدة "+K.pl+'</h1><div class="en">'+K.en+'</div></div></div><div class="l"><b>'+esc(co)+"</b>تاريخ الطباعة: "+esc(pd)+"</div></div>"+
      '<div class="ch">'+chips(kind,D).map(function(c){return"<span>"+esc(c)+"</span>"}).join("")+"</div>"+
      '<div class="kp">'+kp+"</div>"+tableHtml(kind,D.rows,D.T,D.f,"print")+
      '<div class="nt">الرصيد الختامي = أول المدة + الوارد − المنصرف (نفس كشف الحساب). أول المدة من الأستاذ العام + الحركات اللي ما اترحّلتش قبل الفترة.'+(K.b?" الشيكات تحت التحصيل مش داخلة في الرصيد لحد ما تتحصّل.":"")+"</div>"+
      '<div class="sg"><div>المحاسب</div><div>المدير المالي</div><div>المدير العام</div></div>'+
      '<div class="ft"><span>'+esc(co)+"</span><span>ملخص أرصدة "+K.pl+" — "+esc(chips(kind,D)[0])+"</span></div>"+
      "</div></body></html>"}
  function flatDoc(kind,D){
    var K=kindTxt(kind),isB=K.b,T=D.T,pI=isB&&!!T.pin,pO=isB&&!!T.pon,cur=D.cur;
    var b2=function(v){return'<td class="n">'+M(Math.abs(v))+"</td><td"+(nat(v)==="دائن"?' class="r"':"")+">"+nat(v)+"</td>"};
    var pc=function(n,v){return n?'<td class="n">'+M(v)+" ("+n+")</td>":"<td>—</td>"};
    var nv=function(v){return M(Math.abs(v))+(Math.abs(v)<EPS?"":" "+nat(v))};
    var rows=D.rows.map(function(r,i){return"<tr><td>"+(i+1)+"</td><td>"+esc(r.item.code)+'</td><td class="d">'+esc(r.item.name||"")+"</td>"+b2(r.open)+'<td class="n g">'+M(r.incoming)+'</td><td class="n r">'+M(r.outgoing)+"</td>"+b2(r.closing)+(pI?pc(r.pend.inN,r.pend.inV):"")+(pO?pc(r.pend.outN,r.pend.outV):"")+"</tr>"}).join("");
    var kp=function(l,v,c,red){return'<div class="kpi" style="border-right:3px solid '+c+'"'+(red?" data-pdf-red":"")+'><span class="lbl">'+esc(l)+'</span><span class="val">'+esc(v)+"</span></div>"};
    var kps='<div class="kpis">'+kp("الرصيد الختامي",nv(T.c),"#0f2a52",T.c<-.004)+kp("أول المدة",nv(T.o),"#1e40af",T.o<-.004)+kp("وارد",M(T.i),"#15803d")+kp("منصرف",M(T.u),"#b91c1c",true)+(isB?kp("شيكات تحت التحصيل",(T.pin||T.pon)?M(T.piv)+" ("+T.pin+")":"لا يوجد","#b45309"):"")+"</div>";
    var lblT="الإجمالي ("+D.cnt+")";
    var tbl='<table><thead><tr><th>م</th><th>الكود</th><th data-pdf-al="r">'+K.one+"</th><th>أول المدة</th><th>الحالة</th><th>وارد</th><th>منصرف</th><th>الرصيد الختامي</th><th>الحالة</th>"+(pI?"<th>تحت التحصيل</th>":"")+(pO?"<th>دفع معلّقة</th>":"")+"</tr></thead><tbody>"+rows+'</tbody><tfoot><tr><td colspan="3">'+esc(lblT)+"</td>"+b2(T.o)+'<td class="n g">'+M(T.i)+'</td><td class="n r">'+M(T.u)+"</td>"+b2(T.c)+(pI?pc(T.pin,T.piv):"")+(pO?pc(T.pon,T.pov):"")+"</tr></tfoot></table>";
    var css=fontCss()+"\nbody{font-family:CairoEmb,Cairo,Tahoma,Arial;direction:rtl;margin:0;padding:10px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #cbd5e1;padding:3px;font-size:12px}td.n{font-weight:800}td.g{color:#15803d}td.r{color:#b91c1c}tfoot td{font-weight:900;background:#eef2f7}.kpis{display:flex;gap:6px}.kpi{padding:4px 8px;background:#fff}";
    var t="ملخص أرصدة "+K.pl;
    return'<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>'+esc(t)+"</title><style>"+css+"</style></head>"+
      '<body data-pdf-portrait="1" data-cell-wrap="1" data-report-title="'+esc(t)+'" data-report-info="'+esc(chips(kind,D).join("  |  "))+'" data-signs="المحاسب|المدير المالي|المدير العام" data-report-currency="'+esc(cur)+'"><div data-share-page="1">'+kps+tbl+"</div></body></html>"}
  function xlsDoc(kind,D){
    var K=kindTxt(kind),isB=K.b,T=D.T,pend=isB&&(T.pin||T.pon),gl=!!D.f.gl;
    var n2=function(v){return Math.round((Number(v)||0)*100)/100};
    var b2=function(v){return"<td>"+n2(Math.abs(v))+"</td><td>"+nat(v)+"</td>"};
    var rows=D.rows.map(function(r,i){return"<tr><td>"+(i+1)+"</td><td>"+esc(r.item.code)+"</td><td>"+esc(r.item.name||"")+"</td>"+b2(r.open)+"<td>"+n2(r.incoming)+"</td><td>"+n2(r.outgoing)+"</td>"+b2(r.closing)+(pend?"<td>"+n2(r.pend.inV)+"</td><td>"+r.pend.inN+"</td><td>"+n2(r.pend.outV)+"</td><td>"+r.pend.outN+"</td>":"")+(gl?(r.glAvail?"<td>"+n2(r.glBal)+"</td><td>"+n2(r.unposted)+"</td><td>"+n2(r.variance)+"</td><td>"+n2(gdiff(r))+"</td>":'<td colspan="4">مش مربوط بالأستاذ</td>'):"")+"</tr>"}).join("");
    var head="<tr><th>م</th><th>الكود</th><th>"+K.one+"</th><th>أول المدة</th><th>الحالة</th><th>وارد</th><th>منصرف</th><th>الرصيد الختامي</th><th>الحالة</th>"+(pend?"<th>شيكات تحت التحصيل</th><th>عددها</th><th>شيكات دفع معلّقة</th><th>عددها</th>":"")+(gl?"<th>رصيد الأستاذ العام</th><th>حركات غير مرحّلة</th><th>فروق الترحيل</th><th>الفرق عن الأستاذ</th>":"")+"</tr>";
    var foot='<tr><td colspan="3">الإجمالي ('+esc(D.cnt)+")</td>"+b2(T.o)+"<td>"+n2(T.i)+"</td><td>"+n2(T.u)+"</td>"+b2(T.c)+(pend?"<td>"+n2(T.piv)+"</td><td>"+T.pin+"</td><td>"+n2(T.pov)+"</td><td>"+T.pon+"</td>":"")+(gl?"<td>"+n2(T.gb)+"</td><td>"+n2(T.gu)+"</td><td>"+n2(T.gv)+"</td><td>"+n2(T.gd)+"</td>":"")+"</tr>";
    var t="ملخص أرصدة "+K.pl;
    return'<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>'+esc(t)+"</title></head><body><h2>"+esc(t)+" — "+esc(coName())+"</h2><p>"+esc(chips(kind,D).join(" · "))+"</p><table><thead>"+head+"</thead><tbody>"+rows+"</tbody><tfoot>"+foot+"</tfoot></table></body></html>"}

  window.balSumAction=function(kind,action){
    var D=LAST[kind];if(!D)return toast("استنى لحد ما الملخص يظهر","err");
    var K=kindTxt(kind),day=(new Date).toISOString().slice(0,10);
    var base=igSafeFileName((K.b?"ملخص_أرصدة_البنوك_":"ملخص_أرصدة_الخزن_")+day);
    if(action==="excel"){igSaveXlsx(xlsDoc(kind,D),base);toast("تم تجهيز ملف Excel","ok");return}
    var html=printDoc(kind,D),title="ملخص أرصدة "+K.pl,flat=flatDoc(kind,D);
    var pdf=typeof igHtmlStringToVectorPdf==="function"&&!D.f.gl?function(){return igHtmlStringToVectorPdf(flat)}:undefined;
    openReportPreview(html,title,igArToLatin(title)||base,pdf)};
  window.__igBalSumDocs={printDoc:printDoc,flatDoc:flatDoc,xlsDoc:xlsDoc};
})();
