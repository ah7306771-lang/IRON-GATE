(function(){
if(window.__tree21)return;window.__tree21=1;
var SV={
 tree:'<svg viewBox="0 0 24 24"><rect x="9" y="2.5" width="6" height="5" rx="1.2"/><rect x="2.5" y="16.5" width="6" height="5" rx="1.2"/><rect x="15.5" y="16.5" width="6" height="5" rx="1.2"/><path d="M12 7.5v4.5M5.5 16.5V12h13v4.5"/></svg>',
 plus:'<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
 sub:'<svg viewBox="0 0 24 24"><path d="M6 4v9a3 3 0 0 0 3 3h9"/><path d="M15 13l3 3-3 3"/></svg>',
 edit:'<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
 del:'<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
 q:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
 exp:'<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
 col:'<svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>',
 xl:'<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/></svg>',
 doc:'<svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>',
 fil:'<svg viewBox="0 0 24 24"><path d="M3 5h18l-7 8v6l-4-2v-4z"/></svg>',
 chev:'<svg viewBox="0 0 16 16"><path d="M10 3.5 5.5 8 10 12.5"/></svg>'
};
var COLS=[{k:"name",l:"البند"},{k:"code",l:"الكود"},{k:"lvl",l:"المستوى",hm:1},{k:"ct",l:"النوع",hm:1},{k:"cc",l:"مركز التكلفة",hm:1},{k:"co",l:"كود الشركة",hm:1},{k:"n",l:"حركات",hm:1,num:1},{k:"st",l:"الحالة",hm:1}];
function E(s){return wE(s)}
function FS(){W.ui.wt21F=W.ui.wt21F||{};return W.ui.wt21F}
function act(){var F=FS();return Object.keys(F).filter(function(k){return Array.isArray(F[k])})}
function usage(){var u={};W.txns.filter(wLive).forEach(function(t){u[t.cost_item_id]=(u[t.cost_item_id]||0)+1});return u}
function val(x,k,U){var l=Math.min(4,Number(x.level)||1);switch(k){
 case"name":return String(x.name||"");case"code":return wCF(x.code);case"lvl":return l+" · "+WT_LVN[l];
 case"ct":return WIP_CT[x.cost_type]||"";case"cc":var cc=wCC(x.cost_center_id);return cc?(cc.center_code+" "+cc.center_name):"";
 case"co":return String(x.company_id||wCo()||"");case"n":return U[x.id]?String(U[x.id]):"";case"st":return x.is_active===false?"موقوف":"فعّال"}return""}
window.wt21Val=val;
function qMatch(x,q){if(!q)return true;var ql=q.toLowerCase(),qd=q.replace(/[-\s]/g,"");return String(x.name||"").toLowerCase().indexOf(ql)>=0||(/^\d+$/.test(qd)&&String(x.code).indexOf(qd)===0)}
var oVisible=window.wtVisible;
function visible(){
 var q=String(W.ui.itemQ||"").trim(),A=act();W._wt21Ctx=null;
 if(!A.length)return oVisible.apply(this,arguments);
 var F=FS(),U=usage(),hit=new Set(),ctx=new Set(),n=0,sets={};A.forEach(function(k){sets[k]=new Set(F[k])});
 W.items.forEach(function(x){if(!qMatch(x,q))return;for(var i=0;i<A.length;i++){if(!sets[A[i]].has(val(x,A[i],U)))return}
  n++;hit.add(x.code);var pc=x.parent_code,g=0;while(pc&&g++<12){ctx.add(pc);var pp=wItemByCode(pc);pc=pp&&pp.parent_code}});
 W._wtHits=n?n+" نتيجة":"مفيش نتايج";W._wt21Ctx=ctx;W._wt21Hit=hit;
 return W.items.filter(function(x){return hit.has(x.code)||ctx.has(x.code)})}
function filtered(){return !!(String(W.ui.itemQ||"").trim()||act().length)}
function rows(){
 var open=W.ui.itemsOpen,flt=filtered(),sel=W.ui.itemSel,U=usage(),kids={},by={};
 W.items.forEach(function(x){by[x.code]=x;if(x.parent_code)kids[x.parent_code]=(kids[x.parent_code]||0)+1});
 var vis=wtVisible(),ctx=W._wt21Ctx,hit=W._wt21Hit;
 if(!vis.length)return '<tr><td colspan="9" class="wp-empty">'+(flt?"مفيش بنود مطابقة للبحث أو الفلتر":"مفيش بنود لسه — ابدأ بـ «＋ مجموعة رئيسية»")+'</td></tr>';
 var last={};vis.forEach(function(x){last[x.parent_code||""]=x.code});
 var isLast=function(y){return last[y.parent_code||""]===y.code};
 var ce=wCan("edit"),ca=wCan("add"),cd=wCan("delete");
 return vis.map(function(x){
  var l=Math.min(4,Number(x.level)||1),k=kids[x.code]||0,isOpen=flt||open[x.code];
  var ch=[x],pc=x.parent_code,g=0;while(pc&&by[pc]&&g++<12){ch.unshift(by[pc]);pc=by[pc].parent_code}
  var d=ch.length-1,gl="";
  for(var i=0;i<d;i++){var pos=10+i*20+8;
   if(i<d-1){if(!isLast(ch[i+1]))gl+='<i class="wt21-g" style="right:'+pos+'px"></i>'}
   else{gl+='<i class="wt21-g'+(isLast(x)?" e":"")+'" style="right:'+pos+'px"></i><i class="wt21-h" style="right:'+pos+'px"></i>'}}
  if(k&&isOpen)gl+='<i class="wt21-g" style="right:'+(10+d*20+8)+'px;top:50%"></i>';
  var mk=k?'<button class="wt21-tg'+(isOpen?" op":"")+'" type="button" onclick="wtToggle(\''+x.code+'\',event)" title="'+(isOpen?"قفل":"فتح")+'">'+SV.chev+'</button>':'<span class="wt21-dot"></span>';
  var c=ctx&&ctx.has(x.code)&&!(hit&&hit.has(x.code));
  return '<tr class="wt-l'+l+(k||x.is_group?"":" leaf")+(x.is_active===false?" off":"")+(String(sel)===String(x.id)?" sel":"")+(c?" wt21-ctx":"")+'" data-id="'+x.id+'" onclick="wtSel(\''+x.id+'\')" ondblclick="'+(ce?"wipItemForm('"+x.id+"')":"")+'">'+
  '<td class="wt-name wt21-name" style="--d:'+d+';padding-right:'+(10+d*20+26)+'px!important">'+gl+'<span class="wt21-mk" style="right:'+(10+d*20-1)+'px">'+mk+'</span><div class="wt21-nm"><span class="wt21-tx">'+E(x.name)+'</span>'+(k?'<span class="wt-k">'+k+'</span>':'')+'</div></td>'+
  '<td class="wt-code">'+E(wCF(x.code))+'</td>'+
  '<td class="wt-hm wt-nw"><span class="wt-lv wt-lv'+l+'">'+l+' · '+WT_LVN[l]+'</span></td>'+
  '<td class="wt-hm wt-nw">'+E(WIP_CT[x.cost_type]||"")+'</td>'+
  '<td class="wt-hm">'+E(val(x,"cc",U))+'</td>'+
  '<td class="wt-co wt-hm">'+E(x.company_id||wCo())+'</td>'+
  '<td class="n wt-hm">'+(U[x.id]||"")+'</td>'+
  '<td class="wt-hm">'+(x.is_active===false?'<span class="wt-st off">موقوف</span>':'<span class="wt-st">فعّال</span>')+'</td>'+
  '<td class="wt-act" onclick="event.stopPropagation()">'+(ca&&l<4?'<button class="wt-i" type="button" title="إضافة فرعي" onclick="wipItemForm(null,\''+x.code+'\')">＋</button>':'')+(ce?'<button class="wt-i" type="button" title="تعديل" onclick="wipItemForm(\''+x.id+'\')">✎</button>':'')+(cd?'<button class="wt-i dng" type="button" title="حذف" onclick="wipItemDelete(\''+x.id+'\')">🗑</button>':'')+'</td></tr>'}).join("")}
function bar(){var s=W.ui.itemSel?wItem(W.ui.itemSel):null,ca=wCan("add"),ce=wCan("edit"),cd=wCan("delete"),lv=s?Number(s.level):0;
 var b=function(ic,lab,fn,dis,cls){return '<button class="wt21-b'+(cls?" "+cls:"")+'" type="button" '+(dis?"disabled":"")+' onclick="'+fn+'"><span class="g">'+SV[ic]+'</span><span class="t">'+lab+'</span></button>'};
 return '<span class="wt21-act" style="display:contents">'+b("plus","مجموعة رئيسية","wipItemForm(null,'')",!ca,"pri")+b("sub","إضافة فرعي",s?"wipItemForm(null,'"+s.code+"')":"",!ca||!s||lv>=4)+b("edit","تعديل",s?"wipItemForm('"+s.id+"')":"",!ce||!s)+b("del","حذف",s?"wipItemDelete('"+s.id+"')":"",!cd||!s,"dng")+'</span>'+
  '<span class="wt21-sel" title="'+(s?E(wCF(s.code)+" "+s.name):"")+'">'+(s?'المحدد: <b>'+E(wCF(s.code))+'</b> '+E(s.name):"اختار بند علشان تعدّل أو تضيف تحته")+'</span>'}
function tools(){var U=W.ui,A=act();
 return '<div class="wt21-bar no-print" data-igmx-off="1"><span class="wt21-logo" title="شجرة بنود المقاولات">'+SV.tree+'</span><span id="wtBar" style="display:contents">'+bar()+'</span><span class="wt21-sep"></span>'+
 '<span class="wt21-qw">'+SV.q+'<input class="wp-in wt21-q" placeholder="بحث بالاسم أو الكود" value="'+E(U.itemQ||"")+'" oninput="wtSearch(this.value)"></span><span class="wt21-hits" id="wtHits">'+(filtered()?(wtVisible(),W._wtHits||""):"")+'</span>'+
 '<button class="wt21-b" type="button" onclick="wtOpenTo(9)" title="فتح الكل"><span class="g">'+SV.exp+'</span><span class="t">فتح الكل</span></button>'+
 '<button class="wt21-b" type="button" onclick="W.ui.itemsOpen={};W.ui.itemDepth=1;wipRefresh()" title="إغلاق الكل"><span class="g">'+SV.col+'</span><span class="t">إغلاق الكل</span></button>'+
 '<select class="wp-in wt21-dep" onchange="wtOpenTo(+this.value)"><option value="0" '+(!U.itemDepth?"selected":"")+'>إظهار حتى…</option>'+[1,2,3,4].map(function(l){return '<option value="'+l+'" '+(U.itemDepth===l?"selected":"")+'>المستوى '+l+'</option>'}).join("")+'</select>'+
 (A.length?'<button class="wt21-b fx" type="button" onclick="wt21Clear()" title="مسح كل الفلاتر"><span class="g">'+SV.fil+'</span><span class="t">مسح الفلاتر ('+A.length+')</span></button>':'')+
 '<span class="wt21-sep"></span>'+
 '<button class="wt21-b" type="button" onclick="wtXlsx()"><span class="g xl">'+SV.xl+'</span><span class="t">Excel</span></button>'+
 '<button class="wt21-b" type="button" onclick="wtPrint()"><span class="g">'+SV.doc+'</span><span class="t">عرض</span></button></div>'}
function thead(){var F=FS();return '<thead><tr>'+COLS.map(function(c){var on=Array.isArray(F[c.k]);return '<th class="'+(c.hm?"wt-hm ":"")+(c.num?"n ":"")+(on?"on":"")+'" onclick="wt21Open(\''+c.k+'\',this,event)" oncontextmenu="wt21Open(\''+c.k+'\',this,event)" title="فلتر «'+c.l+'»"><span class="wt21-th"><span>'+c.l+'</span><span class="wt21-fb">'+SV.fil+'</span></span></th>'}).join("")+'<th class="no-print" style="cursor:default"></th></tr></thead>'}
function view(){var h=String(oView.apply(this,arguments));
 var a=h.indexOf('<div class="wt-tools'),b=h.indexOf('<div class="wp-tw wt-tw"');
 if(a>=0&&b>a)h=h.slice(0,a)+tools()+"\n  "+h.slice(b);
 h=h.replace('<table class="wp-t wt-t" id="wtTable">','<table class="wp-t wt-t wt21" id="wtTable">');
 var t=h.indexOf('id="wtTable">');if(t>=0){var s=h.indexOf("<thead>",t),e=h.indexOf("</thead>",s);if(s>=0&&e>s)h=h.slice(0,s)+thead()+h.slice(e+8)}
 return h}
var oView=window.wipItemsView;
/* ===== نافذة الفلتر ===== */
var P=null;
function closePop(){var p=document.getElementById("wt21Pop");if(p)p.remove();P=null;document.removeEventListener("mousedown",outside,true);document.removeEventListener("keydown",esc,true)}
function outside(e){var p=document.getElementById("wt21Pop");if(p&&!p.contains(e.target))closePop()}
function esc(e){if(e.key==="Escape")closePop();else if(e.key==="Enter"&&P)wt21Ok()}
function listHtml(){var q=P.q.toLowerCase(),vs=P.vals.filter(function(o){return !q||(o.v||"(فارغ)").toLowerCase().indexOf(q)>=0});P.shown=vs;
 if(!vs.length)return '<div class="nores">مفيش قيم مطابقة</div>';
 var all=vs.every(function(o){return P.sel.has(o.v)});
 return '<label class="it all"><input type="checkbox" '+(all?"checked":"")+' onchange="wt21All(this.checked)"><span class="v">'+(q?"تحديد نتايج البحث":"تحديد الكل")+'</span><span class="c">'+vs.length+'</span></label>'+
 vs.slice(0,600).map(function(o,i){return '<label class="it'+(o.v===""?" bl":"")+'"><input type="checkbox" data-i="'+i+'" '+(P.sel.has(o.v)?"checked":"")+' onchange="wt21Tick('+i+',this.checked)"><span class="v" title="'+E(o.v)+'">'+(o.v===""?"(فارغ)":E(o.v))+'</span><span class="c">'+o.c+'</span></label>'}).join("")}
function paint(){var p=document.getElementById("wt21Pop");if(!p)return;p.querySelector(".ls").innerHTML=listHtml()}
window.wt21Open=function(k,th,ev){if(ev){ev.preventDefault();ev.stopPropagation()}closePop();
 var col=COLS.filter(function(c){return c.k===k})[0];if(!col)return;
 var U=usage(),m={};W.items.forEach(function(x){var v=val(x,k,U);m[v]=(m[v]||0)+1});
 var vals=Object.keys(m).map(function(v){return{v:v,c:m[v]}});
 vals.sort(function(a,b){if(a.v==="")return -1;if(b.v==="")return 1;if(col.num)return Number(a.v)-Number(b.v);return a.v.localeCompare(b.v,"ar",{numeric:true})});
 var F=FS(),cur=Array.isArray(F[k])?new Set(F[k]):new Set(vals.map(function(o){return o.v}));
 P={k:k,vals:vals,sel:cur,q:""};
 var d=document.createElement("div");d.id="wt21Pop";d.className="wt21-pop";
 d.innerHTML='<div class="hd">'+SV.fil.replace("<svg",'<svg style="width:14px;height:14px;stroke:#0f766e;fill:none;stroke-width:2"')+' فلتر «'+col.l+'»<small>'+vals.length+' قيمة</small></div><div class="bd"><input class="s" placeholder="ابحث في القيم…" oninput="wt21PopQ(this.value)"><div class="ls"></div></div><div class="ft"><button class="ok" type="button" onclick="wt21Ok()">تطبيق</button><button class="cl" type="button" onclick="wt21ClearCol()">مسح الفلتر</button><button type="button" onclick="wt21Close()">إلغاء</button></div>';
 document.body.appendChild(d);paint();
 var r=(th||document.body).getBoundingClientRect(),vw=window.innerWidth||1200,vh=window.innerHeight||800,w=d.offsetWidth||290;
 var left=Math.max(8,Math.min(vw-w-8,r.right-w)),top=r.bottom+4;if(top+430>vh)top=Math.max(8,vh-440);
 d.style.left=left+"px";d.style.top=top+"px";
 setTimeout(function(){document.addEventListener("mousedown",outside,true);document.addEventListener("keydown",esc,true);var s=d.querySelector("input.s");if(s&&!(window.innerWidth<760))s.focus()},0)};
window.wt21PopQ=function(v){if(!P)return;P.q=String(v||"").trim();paint()};
window.wt21Tick=function(i,on){if(!P||!P.shown[i])return;var v=P.shown[i].v;if(on)P.sel.add(v);else P.sel.delete(v);var a=document.querySelector("#wt21Pop label.all input");if(a)a.checked=P.shown.every(function(o){return P.sel.has(o.v)})};
window.wt21All=function(on){if(!P)return;P.shown.forEach(function(o){if(on)P.sel.add(o.v);else P.sel.delete(o.v)});paint()};
window.wt21Ok=function(){if(!P)return;var F=FS(),k=P.k;
 var allow=P.q?P.shown.filter(function(o){return P.sel.has(o.v)}).map(function(o){return o.v}):P.vals.filter(function(o){return P.sel.has(o.v)}).map(function(o){return o.v});
 if(!P.q&&allow.length===P.vals.length)delete F[k];else F[k]=allow;
 closePop();wipRefresh()};
window.wt21ClearCol=function(){if(!P)return;delete FS()[P.k];closePop();wipRefresh()};
window.wt21Close=closePop;
window.wt21Clear=function(){W.ui.wt21F={};closePop();wipRefresh()};
/* ===== التصدير والعرض ===== */
function dataRows(){var U=usage();var list=filtered()?wtVisible():W.items.slice();var by={};W.items.forEach(function(x){by[x.code]=x});
 return list.map(function(x){var l=Math.min(4,Number(x.level)||1),d=0,pc=x.parent_code,g=0;while(pc&&by[pc]&&g++<12){d++;pc=by[pc].parent_code}
  return{x:x,l:l,d:d,grp:!!(x.is_group||W.items.some(function(y){return y.parent_code===x.code})),ctx:!!(W._wt21Ctx&&W._wt21Ctx.has(x.code)&&!(W._wt21Hit&&W._wt21Hit.has(x.code))),U:U}})}
var oAll=window.wtAllRows;
function allRows(){if(!filtered())return oAll.apply(this,arguments);return dataRows().map(function(r){var x=r.x;return [wCF(x.code),x.name,r.l,WT_LVN[r.l],WIP_CT[x.cost_type]||"",val(x,"cc",r.U),x.company_id||wCo(),x.is_active===false?"موقوف":"فعّال"]})}
function fltText(){var out=[],F=FS(),q=String(W.ui.itemQ||"").trim();if(q)out.push("بحث: "+q);
 act().forEach(function(k){var c=COLS.filter(function(o){return o.k===k})[0],v=F[k];out.push((c?c.l:k)+": "+(v.length?v.slice(0,3).map(function(s){return s===""?"(فارغ)":s}).join("، ")+(v.length>3?" +"+(v.length-3):""):"لا شيء"))});return out}
window.wt21ReportHtml=function(){
 var R=dataRows(),co=wCo(),cnt=[0,0,0,0,0];R.forEach(function(r){if(!r.ctx)cnt[r.l]++});
 var BG=["","#e3edf7","#f1f4f8","#ffffff","#fcfaf3"],BAR=["","#2f5f8f","#7f93ab","#e2c675","#eadcb4"],CL=["","#123a63","#2f3e52","#1f2937","#475569"];
 var body=R.map(function(r,i){var x=r.x,l=r.l,bold=r.grp?(l===1?900:800):500,bg=r.grp?BG[l]:"#fff";
  var st='background:'+bg+';color:'+(r.grp?CL[l]:"#1f2937")+';font-weight:'+bold+(r.ctx?';opacity:.6':'');
  var mark=r.grp?'<span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:'+BAR[l]+';margin-inline-end:7px;vertical-align:middle"></span>':'<span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:#a3b1c2;margin-inline-end:8px;vertical-align:middle"></span>';
  return '<tr><td style="'+st+';border-inline-start:4px solid '+(r.grp?BAR[l]:"#eef1f5")+';direction:ltr;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums;color:'+(r.grp?CL[l]:"#0f5f58")+'">'+E(wCF(x.code))+'</td>'+
  '<td style="'+st+';text-align:right;white-space:normal;padding-right:'+(8+r.d*22)+'px">'+mark+E(x.name)+'</td>'+
  '<td style="'+st+'">'+l+' · '+WT_LVN[l]+'</td><td style="'+st+'">'+E(WIP_CT[x.cost_type]||"")+'</td>'+
  '<td style="'+st+';text-align:right;white-space:normal">'+E(val(x,"cc",r.U))+'</td>'+
  '<td style="'+st+'">'+(x.is_active===false?'<span style="color:#9a3412">موقوف</span>':'<span style="color:#166534">فعّال</span>')+'</td></tr>'}).join("");
 var table='<table class="rprt-tbl wt21r"><thead><tr><th style="width:120px">الكود</th><th>البند</th><th style="width:120px">المستوى</th><th style="width:80px">النوع</th><th>مركز التكلفة</th><th style="width:70px">الحالة</th></tr></thead><tbody>'+body+'</tbody><tfoot><tr><td colspan="6" style="text-align:right">إجمالي البنود: '+R.filter(function(r){return !r.ctx}).length+'</td></tr></tfoot></table>';
 var kp=[];[1,2,3,4].forEach(function(l){if(cnt[l])kp.push({lbl:WT_LVN[l],val:String(cnt[l]),color:BAR[l]})});kp.push({lbl:"الإجمالي",val:String(cnt[1]+cnt[2]+cnt[3]+cnt[4]),color:"#0f766e"});
 var chips=[co?("كود الشركة "+co+" — "+wCoName(co)):"كل الشركات"].concat(fltText());
 var html=igProReportHtml({emoji:"🌳",title:"شجرة بنود المقاولات",titleEn:"CONTRACT COST ITEMS TREE",sub:R.length+" بند",filters:chips,kpis:kp,tableHtml:table});
 html=html.replace("@page{size:A4 landscape;margin:5mm}",'@page{size:A4 portrait;margin:9mm 7mm 12mm;@bottom-center{content:"صفحة " counter(page) " من " counter(pages);font-size:9px;color:#64748b;font-family:Cairo,CairoEmb,Tahoma,sans-serif}}');
 html=html.replace("</style></head>","table.wt21r tbody td{border-bottom:1px solid #e6ebf1!important;font-size:11.5px}table.wt21r tbody tr:nth-child(even) td{filter:none}table.wt21r thead th{background:#0f2a52!important;color:#fff!important;border-color:#24426e!important}@media print{table.wt21r tbody td{font-size:9.5px!important;padding-top:3px!important;padding-bottom:3px!important}}</style></head>");
 var logo="";try{logo=window.coLogoCur&&window.coLogoCur()||""}catch(e){}
 if(logo)html=html.replace('<span class="emoji">🌳</span>','<img src="'+logo+'" alt="" style="height:38px;max-width:90px;object-fit:contain;background:#fff;border-radius:6px;padding:2px">');
 return html};
function view2(){try{var h=wt21ReportHtml();openReportPreview(h,"شجرة بنود المقاولات","شجرة_بنود_المقاولات_"+(wCo()||"all"))}catch(e){console.error(e);wToast("تعذّر تجهيز العرض","err")}}
/* ===== تركيب ===== */
function bind(name,fn){fn.__tree21=1;window[name]=fn;try{(0,eval)(name+"=window."+name)}catch(e){}}
function hook(){if(typeof window.wipItemsView!=="function"||typeof window.wtRowsHtml!=="function")return false;if(window.wipItemsView.__tree21)return true;
 oView=window.wipItemsView;oVisible=window.wtVisible;oAll=window.wtAllRows;
 bind("wtVisible",visible);bind("wtRowsHtml",rows);bind("wtBarHtml",bar);bind("wipItemsView",view);bind("wtAllRows",allRows);bind("wtPrint",view2);
 return true}
if(!hook()){var n=0,iv=setInterval(function(){if(hook()||++n>40)clearInterval(iv)},250)}
})();