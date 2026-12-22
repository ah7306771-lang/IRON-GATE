
/* شاشة اعتماد أمر البيع على الموبايل — طبقة عرض جديدة فوق الشاشة الحالية.
   مفيش تغيير في البيانات ولا في منطق الاعتماد: كل الأزرار بتنادي نفس دوال الشاشة الأصلية. */
(function(){
function ic(p,s){return'<svg width="'+(s||17)+'" height="'+(s||17)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+"</svg>"}
var I={stamp:ic('<path d="M5 21h14"/><path d="M6 21v-2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2"/><path d="M12 17v-4"/><path d="M9.5 13a2.5 2.5 0 1 1 5 0c0 1.5-1 2-2.5 2s-2.5-.5-2.5-2Z"/>',17),
cycle:ic('<circle cx="5" cy="6" r="2.4"/><circle cx="19" cy="6" r="2.4"/><circle cx="12" cy="18" r="2.4"/><path d="M7.4 6h9.2M6.3 8.2l3.9 7.6M17.7 8.2l-3.9 7.6"/>',15),
check:ic('<path d="M20 6 9 17l-5-5"/>',16),checkSm:ic('<path d="M20 6 9 17l-5-5"/>',13),x:ic('<path d="M18 6 6 18M6 6l12 12"/>',16),
print:ic('<path d="M6 9V3h12v6"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="7" rx="1"/>',16),
excel:ic('<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9.5h18M3 15.5h18M9.5 3v18M15.5 3v18"/>',16),
refresh:ic('<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/>',16),search:ic('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',16),
items:ic('<path d="M21 8 12 3 3 8v8l9 5 9-5V8Z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/>',15),warn:ic('<path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 10v4M12 17.5h.01"/>',14),
empty:ic('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8.5 11h5"/>',24),details:ic('<path d="M4 6h16M4 12h16M4 18h16"/>',16),
info:ic('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/>',15),send:ic('<path d="m22 2-7 20-4-9-9-4 20-7Z"/><path d="M22 2 11 13"/>',14)};
var ROOT=null,SH=null,Q="",OPEN={},AT=new Date(),gT=0,busy=0;
function $(id){return document.getElementById(id)}
function E(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function M(v){try{return acctM(v)}catch(e){return Number(v||0).toLocaleString("en-US",{maximumFractionDigits:2})}}
function money(v){return'<span class="num">'+M(v)+"</span>"}
function dmy(s){s=String(s||"").slice(0,10);var m=s.match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?m[3]+"/"+m[2]+"/"+m[1]:s||"—"}
function dt(s){if(!s)return"—";var d=new Date(s);if(isNaN(d))return E(s);var p=function(n){return(n<10?"0":"")+n};return p(d.getDate())+"/"+p(d.getMonth()+1)+"/"+d.getFullYear()+" "+p(d.getHours())+":"+p(d.getMinutes())}
function hm(d){var h=d.getHours(),m=d.getMinutes();return(h%12||12)+":"+(m<10?"0":"")+m+(h<12?" ص":" م")}
function on(){try{return document.documentElement.classList.contains("igmx")&&typeof currentPage!=="undefined"&&currentPage==="salesApproval"}catch(e){return false}}
function st(o){try{return soApprStatus(o)}catch(e){return"pending"}}
function mine(o){try{return!!soApprIsApprover(o)}catch(e){return false}}
function pill(o){var s=st(o);return s==="approved"?"معتمد":s==="rejected"?"مرفوض":mine(o)?"بانتظار اعتمادك":(function(){try{return soApprLvText(o)}catch(e){return"بانتظار الاعتماد"}})()}
function calc(o,c){try{return acctCalc(o,c.ctx,c.cm)||{}}catch(e){return{}}}
function val(o,c){var k=calc(o,c);if(k.val)return+k.val;try{return+acctOrderValue(o)||0}catch(e){return 0}}
function uName(it){try{return uomLineName(it.diameter,it)||""}catch(e){return it.unitName||""}}
function uQty(it){try{return uomLineShown(it.diameter,it)}catch(e){return it.qty}}
function gName(id){try{var g=(state.itemGroups||[]).find(function(x){return String(x.id)===String(id)});return g?g.name:""}catch(e){return""}}
function lineTot(it){try{var c=soLineCalc(it,0);return c.total!=null?+c.total:c.net!=null?+c.net:(+c.subtotal||0)+(+c.tax||0)}catch(e){return 0}}
function rowsFor(f){var sv=saF.st;try{if(f!=null)saF.st=f;return saRows()}finally{saF.st=sv}}
function qf(list){var q=Q.trim().toLowerCase();if(!q)return list;return list.filter(function(o){return[o.orderNo,o.customer,o.supplier].some(function(v){return String(v||"").toLowerCase().indexOf(q)>=0})})}
function creator(o){try{var n=saOwner(o);return n?soApprUserName(n):""}catch(e){return""}}
function created(o){var l=(o.appr&&o.appr.log||[]).find(function(x){return x.act==="submit"});return l?l.at:""}
function ctxs(){var c={};try{c.ctx=acctCtx();c.cm=acctCustMap()}catch(e){}return c}

function card(o,c){
 var id=E(o.id),s=st(o),m=mine(o),k=calc(o,c),open=!!OPEN[o.id],sel=saSel.has(o.id),n=(o.items||[]).length,v=val(o,c),pend=s==="pending";
 var meta=[o.supplier?"المورد: "+E(o.supplier):"",E(o.address||""),E(o.paymentMethod||o.paymentTerms||"")].filter(Boolean);
 var h='<article class="order'+(sel&&pend?" sel":"")+(open?" open":"")+(pend?"":" done")+'" data-id="'+id+'"><div class="o-main"><div class="o-head">';
 h+='<label class="o-check" aria-label="تحديد أمر '+E(o.orderNo)+'"><span class="cb"><input type="checkbox" data-sel="'+id+'"'+(sel?" checked":"")+(m&&pend?"":" disabled")+"><i>"+I.checkSm+"</i></span></label>";
 h+='<span class="o-r1"><span class="o-no"><small>أمر بيع</small><button type="button" class="o-no-link num" data-order="'+id+'" aria-label="فتح أمر بيع '+E(o.orderNo)+'">'+E(o.orderNo||"—")+'</button></span><span class="pill '+s+'"><i></i>'+E(pill(o))+'</span><span class="o-date num">'+dmy(o.date)+"</span></span></div>";
 h+='<div class="o-body"><span class="o-cust">'+E(o.customer||"—")+"</span>";
 if(meta.length)h+='<span class="o-meta">'+meta.map(function(x){return"<span>"+x+"</span>"}).join('<span class="sep">•</span>')+"</span>";
 h+='<span class="o-r3"><span class="o-total"><b>'+(v?money(v):"—")+"</b><span>"+(v?"ج.م شامل الضريبة":"الأمر بدون أسعار")+"</span></span></span>";
 h+='<span class="o-bar"><button type="button" class="ab ic-only items" data-open="'+id+'" aria-expanded="'+open+'" aria-label="أصناف الأمر، '+n+' صنف">'+I.items+'<span class="n num">'+n+"</span></button>";
 if(pend&&m)h+='<button type="button" class="ab approve" data-approve="'+id+'">'+I.check+'اعتماد</button><button type="button" class="ab reject" data-reject="'+id+'">'+I.x+"رفض</button>";
 else{var la=null;try{la=saLast(o)}catch(e){}h+='<span class="ab spacer" style="justify-content:flex-start;font-size:11.5px;font-weight:800;color:var(--muted);padding:0 2px">'+E(pend?pill(o):(la?la.label+" · "+(la.name||""):pill(o)))+"</span>"}
 h+='<button type="button" class="ab ic-only details" data-details="'+id+'" aria-label="تفاصيل الأمر'+(k.over?" — يوجد تنبيه ائتماني":"")+'">'+I.details+(k.over?'<span class="warn-dot" aria-hidden="true">!</span>':"")+"</button>";
 h+='<button type="button" class="ab ic-only print" data-print="'+id+'" aria-label="طباعة الأمر">'+I.print+"</button></span></div></div>";
 if(open)h+=lines(o,v);
 return h+"</article>"}
function lines(o,v){var L=o.items||[];var h='<div class="o-detail"><div class="ln hd"><span>الصنف</span><span class="e">الكمية</span><span class="e">السعر</span><span class="e">الإجمالي</span></div>';
 h+=L.map(function(it){var p=+it.unitPrice||0,t=p?lineTot(it):0,u=uName(it),g=gName(it.group);return'<div class="ln"><span class="nm">'+E(it.diameter||"—")+(g||it.type?"<small>"+E(g||it.type)+"</small>":"")+'</span><span class="e"><span class="num">'+E(uQty(it))+"</span> "+E(u)+'</span><span class="e">'+(p?money(p):"—")+'</span><span class="e">'+(t?money(t):"—")+"</span></div>"}).join("");
 h+='<div class="ln tot"><span>إجمالي الأمر</span><span class="e">'+(v?money(v)+" ج.م":"—")+"</span></div></div>";return h}

function paint(){
 if(!on()){unmount();return}
 var c=$("content");if(!c||busy)return;busy=1;try{
 if(!ROOT){ROOT=document.createElement("div");ROOT.id="ig24ap";ROOT.setAttribute("data-igmx-off","1");ROOT.addEventListener("click",click);ROOT.addEventListener("change",change);ROOT.addEventListener("input",input)}
 if(ROOT.parentNode!==c)c.insertBefore(ROOT,c.firstChild);
 if(!c.classList.contains("ig24on"))c.classList.add("ig24on");if(c.classList.contains("ig24fail"))c.classList.remove("ig24fail");
 var cx=ctxs(),all=rowsFor("all"),pend=all.filter(function(o){return st(o)==="pending"}),myP=pend.filter(mine);
 var rows=qf(saRows()),shown=rows.slice(0,typeof saShown==="number"?saShown:50);
 var sel=all.filter(function(o){return saSel.has(o.id)});
 var chips=[["pending","بانتظار الاعتماد"],["all","الكل"],["approved","معتمد"],["rejected","مرفوض"]].map(function(f){var n=f[0]==="all"?all.length:all.filter(function(o){return st(o)===f[0]}).length;return'<button type="button" class="chip" data-f="'+f[0]+'" aria-pressed="'+(saF.st===f[0])+'">'+f[1]+'<span class="n num">'+n+"</span></button>"}).join("");
 var selectable=rows.filter(function(o){return mine(o)&&st(o)==="pending"});
 var allOn=selectable.length>0&&selectable.every(function(o){return saSel.has(o.id)});
 var sum=sel.length?"تم تحديد <b>"+sel.length+"</b> · الإجمالي <b>"+money(sel.reduce(function(a,o){return a+val(o,cx)},0))+"</b> ج.م":(rows.length?"إجمالي المعروض <b>"+money(rows.reduce(function(a,o){return a+val(o,cx)},0))+"</b> ج.م":"");
 var off="";try{if(!soApprCfg().enabled)off='<div class="flag">'+I.info+"<span>دورة اعتماد أوامر البيع غير مفعّلة حاليًا، فمفيش أوامر للاعتماد.</span></div>"}catch(e){}
 var list;
 if(saF.st==="pending"&&!pend.length&&!Q.trim())list='<div class="all-clear"><span class="ic">'+I.check+"</span><div><b>لا توجد أوامر بانتظار الاعتماد</b><span>اكتملت كل الاعتمادات. الأوامر الجديدة هتظهر هنا أول ما تتبعت.</span></div></div>";
 else if(!rows.length)list='<div class="empty"><span class="eic">'+I.empty+"</span><b>لا توجد أوامر مطابقة</b><p>"+(Q.trim()?"لا توجد نتائج لبحث «"+E(Q.trim())+"» ضمن الحالة المحددة.":"لا توجد أوامر ضمن الحالة المحددة.")+'</p><button type="button" data-reset="1">عرض كل الأوامر</button></div>';
 else list=shown.map(function(o){return card(o,cx)}).join("")+(rows.length>shown.length?'<button type="button" class="more" data-more="1">عرض المزيد ('+(rows.length-shown.length)+")</button>":"");
 var h=off+'<section class="hero"><div class="hero-top"><span class="ic">'+I.stamp+'</span><h3>طلبات بانتظار اعتمادك <span class="cnt">'+(myP.length?"("+myP.length+")":"")+'</span></h3><button type="button" class="cycle-btn" data-cycle="1">'+I.cycle+"دورة الاعتماد</button></div>"+
 '<div class="stats"><div class="stat"><b class="num">'+all.length+'</b><span>إجمالي الأوامر</span></div><div class="stat"><b class="num'+(pend.length?" warn":"")+'">'+pend.length+'</b><span>بانتظار الاعتماد</span></div><div class="stat"><b class="time num">'+hm(AT)+"</b><span>آخر تحديث للأرصدة</span></div></div></section>"+
 '<nav class="tools" aria-label="إجراءات الاعتماد"><button type="button" class="tool approve" data-t="approve"'+(sel.length?"":" disabled")+'><span class="tic">'+I.check+'<span class="bdg num">'+sel.length+'</span></span><label>اعتماد المحدد</label></button>'+
 '<button type="button" class="tool reject" data-t="reject"'+(sel.length?"":" disabled")+'><span class="tic">'+I.x+'<span class="bdg num">'+sel.length+'</span></span><label>رفض المحدد</label></button>'+
 '<button type="button" class="tool" data-t="print"><span class="tic">'+I.print+'</span><label>طباعة</label></button><button type="button" class="tool" data-t="excel"><span class="tic">'+I.excel+'</span><label>Excel</label></button><button type="button" class="tool" data-t="refresh"><span class="tic">'+I.refresh+"</span><label>تحديث الأرصدة</label></button></nav>"+
 '<div class="search'+(Q?" has":"")+'">'+I.search+'<input id="ig24q" type="search" placeholder="بحث برقم الأمر أو العميل أو المورد…" aria-label="بحث في الأوامر" autocomplete="off" value="'+E(Q)+'"><button type="button" class="clr" data-clr="1" aria-label="مسح البحث">'+I.x+"</button></div>"+
 '<div class="chips" role="group" aria-label="فلترة حسب الحالة">'+chips+"</div>"+
 (rows.length?'<div class="list-head"><label class="sel-all"><span class="cb"><input type="checkbox" data-all="1"'+(allOn?" checked":"")+(selectable.length?"":" disabled")+"><i>"+I.checkSm+"</i></span>تحديد الأوامر بانتظار الاعتماد</label><div class=\"sum\">"+sum+"</div></div>":"")+
 '<div class="ig24-list" style="display:flex;flex-direction:column;gap:8px">'+list+"</div>";
 var foc=document.activeElement&&document.activeElement.id==="ig24q",pos=foc?document.activeElement.selectionStart:0;
 if(ROOT.__h!==h){ROOT.__h=h;ROOT.innerHTML=h;noSkin(ROOT);if(foc){var q=$("ig24q");if(q){q.focus();try{q.setSelectionRange(pos,pos)}catch(e){}}}}
 }finally{busy=0}}
function noSkin(el){if(!el)return;var b=el.querySelectorAll("button");for(var i=0;i<b.length;i++)b[i].__igxB=1}
function unmount(){var c=$("content");if(c&&(c.classList.contains("ig24on")||c.classList.contains("ig24fail")))c.classList.remove("ig24on","ig24fail");if(ROOT&&ROOT.parentNode)ROOT.parentNode.removeChild(ROOT);if(ROOT)ROOT.__h="";closeSheet()}

function find(id){try{return saFind(id)}catch(e){return null}}
function withPrompt(v,fn){var p=window.prompt;window.prompt=function(){return v};try{return fn()}finally{window.prompt=p}}
function click(e){var t=e.target,g=function(a){return t.closest("["+a+"]")},x;
 if(x=g("data-order")){saOpenOrder(x.getAttribute("data-order"));return}
 if(x=g("data-approve")){saApproveOne(x.getAttribute("data-approve"));return}
 if(x=g("data-reject")){var o=find(x.getAttribute("data-reject"));if(o)rejectSheet([o]);return}
 if(x=g("data-open")){var k=x.getAttribute("data-open");OPEN[k]=!OPEN[k];paint();return}
 if(x=g("data-details")){var o2=find(x.getAttribute("data-details"));if(o2)details(o2);return}
 if(x=g("data-print")){var o3=find(x.getAttribute("data-print"));if(o3)soSaleView(o3);return}
 if(x=g("data-f")){saSet("st",x.getAttribute("data-f"));return}
 if(x=g("data-more")){try{saMore(false)}catch(er){saShown=(saShown||50)+50;saRender()}return}
 if(g("data-reset")){Q="";saSet("st","all");return}
 if(g("data-clr")){Q="";paint();var q=$("ig24q");if(q)q.focus();return}
 if(g("data-cycle")){cycle();return}
 if(x=g("data-t")){var a=x.getAttribute("data-t");if(x.disabled)return;
  if(a==="approve")saBulkApprove();else if(a==="reject"){var l=[...saSel].map(find).filter(function(o){return o&&mine(o)});if(l.length)rejectSheet(l)}
  else if(a==="print")saPrint();else if(a==="excel")saExport();else if(a==="refresh"){AT=new Date();saRefresh()}}}
function change(e){var t=e.target;if(t.hasAttribute("data-sel")){saSelOne(t.getAttribute("data-sel"),t.checked);return}if(t.hasAttribute("data-all")){saSelAll(t.checked)}}
function input(e){if(e.target.id==="ig24q"){Q=e.target.value;paint()}}

function sheet(){if(SH&&SH.isConnected)return SH;SH=document.createElement("div");SH.id="ig24sh";SH.setAttribute("data-igmx-off","1");
 SH.innerHTML='<div class="scrim"></div><section class="sheet" role="dialog" aria-modal="true"><div class="grab"></div><div class="sheet-h"><h3></h3><button type="button" class="x" aria-label="إغلاق">'+I.x+'</button></div><div class="sheet-b"></div><div class="sheet-actions"></div></section>';
 SH.querySelector(".scrim").onclick=closeSheet;SH.querySelector(".x").onclick=closeSheet;noSkin(SH);document.body.appendChild(SH);return SH}
function openSheet(t,b,a){var s=sheet();s.querySelector(".sheet-h h3").textContent=t;s.querySelector(".sheet-b").innerHTML=b;var ac=s.querySelector(".sheet-actions");ac.innerHTML=a||"";noSkin(s);ac.style.display=a?"flex":"none";var sh=s.querySelector(".sheet");sh.style.display="flex";s.style.pointerEvents="auto";
 requestAnimationFrame(function(){requestAnimationFrame(function(){s.querySelector(".scrim").classList.add("on");sh.classList.add("on")})})}
function closeSheet(){if(!SH)return;var sh=SH.querySelector(".sheet");SH.querySelector(".scrim").classList.remove("on");sh.classList.remove("on");SH.style.pointerEvents="none";setTimeout(function(){if(!sh.classList.contains("on"))sh.style.display="none"},280)}
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&SH&&SH.querySelector(".sheet.on"))closeSheet()});

function rejectSheet(list){var cx=ctxs(),one=list.length===1;
 var R=["تجاوز الحد الائتماني","متأخرات على العميل","السعر يحتاج إلى مراجعة","مدة الأجل طويلة","بيانات غير مكتملة"];
 var who=list.map(creator).filter(function(v,i,a){return v&&a.indexOf(v)===i}).join(" و")||"منشئ الأمر";
 var what=one?"أمر بيع <b>"+E(list[0].orderNo)+"</b> — "+E(list[0].customer||""):"<b>"+list.length+" أوامر</b> بإجمالي <b>"+money(list.reduce(function(a,o){return a+val(o,cx)},0))+"</b> ج.م";
 openSheet("رفض "+(one?"الأمر":"الأوامر المحددة"),'<p class="lead">سيتم رفض '+what+'.</p><div class="d-hint">'+I.send+"<span>سبب الرفض هيوصل لـ <b>"+E(who)+"</b>، منشئ "+(one?"الأمر":"الأوامر")+'، عشان يصحّحه ويبعته تاني.</span></div><p class="lead" style="margin-bottom:8px"><b>سبب الرفض</b> — اختر سببًا أو اكتب سببًا آخر:</p><div class="reason-chips">'+R.map(function(r){return'<button type="button" class="rchip" aria-pressed="false" data-r="'+E(r)+'">'+E(r)+"</button>"}).join("")+'</div><textarea id="ig24rs" placeholder="اكتب سبب الرفض…" aria-label="سبب الرفض"></textarea><p class="req-note" id="ig24rn">'+I.info+"<span>سبب الرفض إجباري، ولا يكتمل الرفض بدونه.</span></p>",
  '<button type="button" class="btn ghost" data-x="1">إلغاء</button><button type="button" class="btn danger" id="ig24rg" disabled>'+I.x+" تأكيد الرفض</button>");
 var b=SH.querySelector(".sheet-b"),picked="";function cur(){return $("ig24rs").value.trim()||picked}
 function sync(){var ok=!!cur();$("ig24rg").disabled=!ok;var n=$("ig24rn");n.className="req-note"+(ok?" done":"");n.innerHTML=(ok?I.checkSm:I.info)+"<span>"+(ok?"تم تحديد السبب، وهيتبعت مع الرفض.":"سبب الرفض إجباري، ولا يكتمل الرفض بدونه.")+"</span>"}
 b.querySelectorAll(".rchip").forEach(function(c){c.onclick=function(){var was=c.getAttribute("aria-pressed")==="true";b.querySelectorAll(".rchip").forEach(function(z){z.setAttribute("aria-pressed","false")});c.setAttribute("aria-pressed",was?"false":"true");picked=was?"":c.getAttribute("data-r");sync()}});
 $("ig24rs").addEventListener("input",sync);SH.querySelector("[data-x]").onclick=closeSheet;
 $("ig24rg").onclick=function(){var r=cur();if(!r){$("ig24rn").className="req-note err";return}closeSheet();
  if(one)withPrompt(r,function(){return saRejectOne(list[0].id)});
  else{var keep=new Set(saSel);saSel.clear();list.forEach(function(o){saSel.add(o.id)});var p=withPrompt(r,function(){return saBulkReject()});if(p&&p.then)p.then(null,function(){});keep.forEach(function(id){if(!saSel.has(id)&&!list.some(function(o){return o.id===id}))saSel.add(id)})}}}

function dRow(k,v,cls){return'<div class="d-row"><span class="d-k">'+k+'</span><span class="d-v '+(cls||"")+'">'+v+"</span></div>"}
function dSec(t){return'<h4 class="d-sec">'+t+"</h4>"}
function details(o){var cx=ctxs(),k=calc(o,cx),s=st(o),v=val(o,cx),la=null;try{la=saLast(o)}catch(e){}
 var L=o.items||[],qty=L.reduce(function(a,it){return a+(+uQty(it)||0)},0),h="";
 if(s!=="pending"){var rj=s==="rejected";h+='<div class="d-alert'+(rj?"":" ok")+'"><span class="aic">'+(rj?I.x:I.check)+"</span><div><b>"+(rj?"مرفوض":"معتمد")+(la?" — "+E(la.name||""):"")+"</b><span>"+(la?dt(la.at):"")+(rj&&la&&la.note?"<br>سبب الرفض: "+E(la.note):"")+"</span></div></div>"}
 else if(k.over)h+='<div class="d-alert"><span class="aic">'+I.warn+"</span><div><b>تنبيه ائتماني — راجعه قبل الاعتماد</b><span>الأمر يتعدى الحد الائتماني بـ <b>"+money(k.excess)+" ج.م</b>.</span></div></div>";
 else h+='<div class="d-alert ok"><span class="aic">'+I.check+"</span><div><b>لا يوجد تنبيه ائتماني</b><span>"+(k.limN?"الأمر داخل الحد الائتماني للعميل.":"العميل مالوش حد ائتماني مسجل.")+"</span></div></div>";
 h+=dSec("بيانات الأمر")+dRow("منشئ الأمر",E(creator(o)||"—"))+dRow("وقت الإرسال للاعتماد",'<span class="num">'+dt(created(o))+"</span>")+dRow("تاريخ الأمر",'<span class="num">'+dmy(o.date)+"</span>")+dRow("العميل",E(o.customer||"—"))+dRow("المورد",E(o.supplier||"—"));
 if(o.address)h+=dRow("مكان التسليم",E(o.address));
 if(o.paymentMethod||o.paymentTerms)h+=dRow("الدفع",E(o.paymentMethod||o.paymentTerms));
 h+=dSec("الوضع الائتماني للعميل")+dRow("رصيد المديونية",k.bal==null?"—":money(k.bal)+" ج.م")+(k.nx?dRow("أوراق قبض وشيكات مخصومة",money(k.nx)+" ج.م"):"")+dRow("الحد الائتماني",k.limN?money(k.limN)+" ج.م":"غير محدد");
 if(k.limN&&k.bal!=null){var after=(+k.bal||0)+v,pct=Math.round(after/k.limN*100);h+=dRow("الرصيد بعد اعتماد الأمر",money(after)+" ج.م",k.over?"red":"green")+'<div class="d-row wrap"><span class="d-k">نسبة استخدام الحد بعد الاعتماد</span><span class="d-v '+(k.over?"red":"")+'"><span class="num">'+(pct>999?"+999":pct)+'%</span></span><span class="d-bar" style="padding-inline-start:0"><span class="track" style="display:block"><span class="fill'+(k.over?" over":"")+'" style="display:block;width:'+Math.min(100,Math.max(0,pct))+'%"></span></span></span></div>'+(k.over?dRow("مقدار التجاوز عن الحد",money(k.excess)+" ج.م","red"):dRow("المتاح من الحد بعد الاعتماد",money(k.limN-after)+" ج.م","green"))}
 h+=dSec("قيمة الأمر")+dRow("عدد الأصناف وإجمالي الكمية",'<span class="num">'+L.length+'</span> · <span class="num">'+(Math.round(qty*1000)/1000)+"</span>")+dRow("إجمالي الأمر",v?money(v)+" ج.م":"بدون أسعار");
 if(o.notes)h+=dSec("ملاحظات الأمر")+'<p class="lead" style="margin:0">'+E(o.notes)+"</p>";
 h+=dSec("دورة الاعتماد")+'<div style="padding:4px 0 2px">'+logRows(o)+"</div>";
 openSheet("تفاصيل أمر بيع "+(o.orderNo||"")+" — "+(o.customer||""),h,'<button type="button" class="btn ghost" data-x="1">إغلاق</button><button type="button" class="btn ok" data-go="1">فتح أمر البيع</button>');
 SH.querySelector("[data-x]").onclick=closeSheet;SH.querySelector("[data-go]").onclick=function(){closeSheet();saOpenOrder(o.id)}}
function logRows(o){var A={submit:"أُرسل للاعتماد",approve:"اعتمد",reject:"رفض",reset:"أُعيد للاعتماد",edit:"عُدّل — أُرسل للاعتماد"},lg=(o.appr&&o.appr.log)||[],s=st(o);
 var r=lg.map(function(l){var cls=l.act==="reject"?"rej":"done";return'<div class="stage-row '+cls+'"><span class="pip">'+(cls==="rej"?I.x:I.checkSm)+"</span><div><b>"+E(A[l.act]||l.act)+"</b><span>"+E(l.name||(function(){try{return soApprUserName(l.by)}catch(e){return l.by||""}})())+" · "+dt(l.at)+(l.note?"<br>"+E(l.note):"")+"</span></div></div>"}).join("");
 if(s==="pending")r+='<div class="stage-row now"><span class="pip"><span class="num" style="font-size:12px;font-weight:900">'+(lg.length+1)+'</span></span><div><b>'+E(pill(o))+'<span class="you">المرحلة الحالية</span></b><span>'+(mine(o)?"بانتظار قرارك الآن":"بانتظار صاحب الاعتماد")+"</span></div></div>";
 return r||'<p class="lead">لا توجد خطوات مسجلة.</p>'}
function cycle(){var lv=[];try{lv=soApprCfg().levels||[]}catch(e){}
 var h='<p class="lead">كل أمر بيع بيعدي على مستويات الاعتماد دي بالترتيب، ولا يُحمَّل أي أمر قبل اعتماده النهائي.</p>'+['<div class="stage-row done"><span class="pip">'+I.checkSm+"</span><div><b>إنشاء أمر البيع</b><span>المبيعات بتعمل الأمر وتبعته للاعتماد.</span></div></div>"].concat(lv.map(function(l,i){return'<div class="stage-row"><span class="pip"><span class="num" style="font-size:12px;font-weight:900">'+(i+2)+"</span></span><div><b>"+E(l.name||"مستوى "+(i+1))+"</b><span>"+((l.users||[]).map(function(u){try{return soApprUserName(u)}catch(e){return u}}).join("، ")||"—")+"</span></div></div>"})).join("");
 openSheet("دورة الاعتماد",h)}

function wrap(n,after){var f=window[n];if(typeof f!=="function"||f.__ig24)return;var w=function(){var r=f.apply(this,arguments);try{after()}catch(e){console.error("ig24",e)}return r};w.__ig24=1;w.__orig=f;window[n]=w}
function hook(){wrap("saRender",paint);wrap("saSelUi",paint)}
function guard(){var c=$("content");if(!c)return;var want=document.documentElement.classList.contains("igmx")&&document.body.classList.contains("page-salesApproval");if(!want||(ROOT&&ROOT.isConnected)){if(c.classList.contains("ig24fail"))c.classList.remove("ig24fail");clearTimeout(gT);gT=0;return}if(!gT)gT=setTimeout(function(){gT=0;if(!(ROOT&&ROOT.isConnected)&&document.body.classList.contains("page-salesApproval"))c.classList.add("ig24fail")},2500)}
function tick(){hook();if(on()){if(!(ROOT&&ROOT.isConnected)&&$("saBody"))paint()}else{if(ROOT&&ROOT.isConnected)unmount();var c0=$("content");if(c0&&c0.classList.contains("ig24on"))c0.classList.remove("ig24on")}guard()}
function obs(){var c=$("content");if(c&&!c.__ig24o){c.__ig24o=1;new MutationObserver(tick).observe(c,{childList:true})}}
hook();
new MutationObserver(function(){obs();tick()}).observe(document.body,{attributes:true,attributeFilter:["class"]});
new MutationObserver(function(){obs();tick()}).observe(document.documentElement,{attributes:true,attributeFilter:["class"]});
obs();igPoll(tick,1000);
window.__ig24Paint=paint;
})();

