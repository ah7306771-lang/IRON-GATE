
/* v41 — داشبورد متابعة المشاريع: يغلّف viewConProjects ويضيف مؤشرات + «محتاج انتباه النهارده» + كروت حالة فوق الجدول الأصلي (الجدول كما هو).
   المصدر: state.conProjects/conContracts/conCerts (متزامنة مع con_projects/con_contracts/con_certs) + conProjectActualTotal + conExecutionSummary.
   قراءة فقط — لا يكتب في state ولا في السيرفر. */
(function(){
"use strict";
if(window.__igProjDashV41)return;window.__igProjDashV41=true;
if(typeof viewConProjects!=="function"||typeof conProjectsCalc!=="function")return;
var _orig=viewConProjects;
var ACTS=[];
function E(s){try{return escapeHtml(s==null?"":String(s))}catch(e){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}}
function F(n){try{return fmt(+n||0)}catch(e){return(+n||0).toLocaleString("en-US",{maximumFractionDigits:2})}}
function SH(n){n=+n||0;var a=Math.abs(n);if(a>=1e9)return(n/1e9).toFixed(2).replace(/\.?0+$/,"")+" مليار";if(a>=1e6)return(n/1e6).toFixed(2).replace(/\.?0+$/,"")+" مليون";if(a>=1e3)return(n/1e3).toFixed(a>=1e5?0:1).replace(/\.0$/,"")+" ألف";return String(Math.round(n))}
function D(iso){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso||""));return m?m[3]+"/"+m[2]+"/"+m[1]:"—"}
function P0(x){return x===null||!isFinite(x)?"—":(Math.round(x*10)/10)+"%"}
function tIso(){var d=new Date;return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function DAYS(a,b){return Math.round((Date.parse(String(b).slice(0,10)+"T00:00:00Z")-Date.parse(String(a).slice(0,10)+"T00:00:00Z"))/864e5)}
function act(fn){ACTS.push(fn);return "igPdAct("+(ACTS.length-1)+")"}
window.igPdAct=function(i){try{var f=ACTS[i];if(typeof f==="function")f()}catch(e){try{toast("تعذر فتح الشاشة",true)}catch(_){}}};
function scrollTo_(id){var el=document.getElementById(id);if(el)el.scrollIntoView({behavior:"smooth",block:"start"})}
window.igPdTab=function(b,id){try{document.querySelectorAll(".igpd-tabs button").forEach(function(x){x.classList.toggle("on",x===b)})}catch(e){}scrollTo_(id)};
var ST_AR={active:"جاري",paused:"متوقف",completed:"مكتمل",cancelled:"ملغي"};

function calc(){
 var G=conProjectsCalc(),today=tIso(),certs=state.conCerts||[],contracts=state.conContracts||[];
 var cById={};contracts.forEach(function(c){cById[String(c.id)]=c});
 var rows=[],att=[],legacy=[];
 G.forEach(function(g){
  if(!g.project){legacy.push(g);return}
  var p=g.project,st=p.status||"active",open=(st==="active"||st==="paused");
  var budget=+p.estimatedCost||0,actual=0;try{actual=conProjectActualTotal(p)}catch(e){}
  var list=g.cust.length?g.cust:g.sub,av=0,ev=0,pl=[];
  list.forEach(function(y){var ex=null;try{ex=conExecutionSummary(y.c)}catch(e){}if(!ex)return;if(ex.assignedValue>0){av+=ex.assignedValue;ev+=ex.executedValue}else if((y.c.items||[]).length)pl.push(+ex.pct||0)});
  var exec=av>0?ev/av*100:(pl.length?pl.reduce(function(a,b){return a+b},0)/pl.length:null);
  if(st==="completed"&&exec===null)exec=100;
  var time=null,left=null;
  if(p.startDate&&p.targetEndDate&&p.targetEndDate>p.startDate){time=Math.max(0,Math.min(100,DAYS(p.startDate,today)/DAYS(p.startDate,p.targetEndDate)*100))}
  if(p.targetEndDate)left=DAYS(today,p.targetEndDate);
  var use=budget>0?actual/budget*100:null;
  var ids={};g.cust.concat(g.sub).forEach(function(y){ids[String(y.c.id)]=1});
  var drafts=0,due=0,dueCert=null,dueMax=0;
  certs.forEach(function(x){
   if(!ids[String(x.contractId)])return;
   if(x.status!=="approved"){drafts++;return}
   var c=cById[String(x.contractId)];if(!c||c.partyKind!=="customer")return;
   var net=0;try{net=+conCertCalc(x,c).net||0}catch(e){}
   var paid=0;try{paid=conCertSettledTotal(x)}catch(e){}
   var rem=Math.max(0,net-paid);if(rem>0.005){due+=rem;if(rem>dueMax){dueMax=rem;dueCert=x}}
  });
  var pid=p.id,nm=E(p.name||"(بدون اسم)"),openP=act(function(){conProjectForm(pid)});
  var lv="ok",tag="في المعدل";
  if(!open){lv="mut";tag=ST_AR[st]||st}
  else{
   if(budget>0&&actual>budget){lv="bad";tag="تجاوز الميزانية";att.push({lv:"bad",t:nm+" — التكلفة الفعلية تخطت التقديرية بـ <b>"+F(actual-budget)+"</b>",a:openP,lb:"التكاليف"})}
   if(left!==null&&left<0&&(exec===null||exec<100)){lv="bad";tag=tag==="تجاوز الميزانية"?"متأخر · تجاوز":"متأخر";att.push({lv:"bad",t:nm+" — عدّى ميعاد النهاية المستهدف "+D(p.targetEndDate)+" بـ "+(-left)+" يوم والتنفيذ <b>"+P0(exec)+"</b>",a:openP,lb:"المشروع"})}
   else if(left!==null&&left<=30&&exec!==null&&exec<90){lv="bad";tag=tag==="تجاوز الميزانية"?"متأخر · تجاوز":"قرب النهاية";att.push({lv:"bad",t:nm+" — باقي "+left+" يوم على النهاية المستهدفة "+D(p.targetEndDate)+" والتنفيذ <b>"+P0(exec)+"</b>",a:openP,lb:"المشروع"})}
   if(st==="paused"){if(lv==="ok"){lv="warn";tag="متوقف"}att.push({lv:"warn",t:nm+" — المشروع متوقف"+(exec!==null&&time!==null?" والتنفيذ "+P0(exec)+" مقابل "+P0(time)+" من المدة":""),a:openP,lb:"المشروع"})}
   else if(exec!==null&&time!==null&&time-exec>15){if(lv==="ok"){lv="warn";tag="متأخر عن المدة"}att.push({lv:"warn",t:nm+" — التنفيذ "+P0(exec)+" مقابل "+P0(time)+" من المدة",a:openP,lb:"المشروع"})}
   if(!p.startDate||!p.targetEndDate)att.push({lv:"info",t:nm+" — تاريخ البداية أو النهاية المستهدف مش متسجل",a:openP,lb:"المشروع"});
   if(!(budget>0)&&actual>0.005)att.push({lv:"warn",t:nm+" — عليه تكاليف فعلية <b>"+F(actual)+"</b> ومالوش تكلفة تقديرية",a:openP,lb:"المشروع"});
  }
  if(due>0.005&&dueCert){var cid=dueCert.id;att.push({lv:"warn",t:nm+" — مستحق من العميل على مستخلصات معتمدة <b>"+F(due)+"</b>",a:act(function(){if(typeof conCertSettlementForm==="function")conCertSettlementForm(cid);else go("conCerts")}),lb:"التحصيل"})}
  rows.push({p:p,st:st,open:open,budget:budget,actual:actual,exec:exec,time:time,left:left,use:use,drafts:drafts,due:due,lv:lv,tag:tag,openP:openP,custWorks:g.custWorks,subWorks:g.subWorks});
 });
 var draftsAll=certs.filter(function(x){return x.status!=="approved"}).length;
 if(draftsAll)att.push({lv:"warn",t:draftsAll+" مستخلص مسودة مستني اعتماد (غير محتسب في الأرقام)",a:act(function(){try{conCertContractId=""}catch(e){}go("conCerts")}),lb:"المستخلصات"});
 legacy.forEach(function(g){var n=g.cust.length+g.sub.length;att.push({lv:"info",t:"«"+E(g.name)+"» — "+n+" عقد مش مربوط بمشروع",a:act(function(){go("conContracts")}),lb:"العقود"})});
 var rank={bad:0,warn:1,info:2};att.sort(function(a,b){return rank[a.lv]-rank[b.lv]});
 var ord={bad:0,warn:1,ok:2,mut:3};rows.sort(function(a,b){return ord[a.lv]-ord[b.lv]});
 return {rows:rows,att:att,draftsAll:draftsAll};
}

window.igPdCalc=function(){ACTS=[];return calc()};
function bar(lbl,val,pct,cls){var w=pct===null||!isFinite(pct)?0:Math.max(0,Math.min(100,pct));return '<div class="igpd-bar"><div class="lb"><span>'+lbl+'</span><span>'+val+'</span></div><div class="tr"><div class="fl '+(cls||"")+'" style="width:'+w.toFixed(1)+'%"></div></div></div>'}

function dashHtml(){
 ACTS=[];
 var R=calc(),rows=R.rows,openRows=rows.filter(function(r){return r.open});
 var nAct=rows.filter(function(r){return r.st==="active"}).length,nPau=rows.filter(function(r){return r.st==="paused"}).length,nDone=rows.filter(function(r){return r.st==="completed"}).length;
 var est=openRows.reduce(function(a,r){return a+r.budget},0),actl=openRows.reduce(function(a,r){return a+r.actual},0);
 var over=openRows.filter(function(r){return r.budget>0&&r.actual>r.budget}),overSum=over.reduce(function(a,r){return a+r.actual-r.budget},0);
 var due=rows.reduce(function(a,r){return a+r.due},0);
 var goCards=act(function(){scrollTo_("igPdCards")}),goAtt=act(function(){scrollTo_("igPdAtt")}),goTbl=act(function(){scrollTo_("igPdTable")}),goCerts=act(function(){try{conCertContractId=""}catch(e){}go("conCerts")});
 var k=function(cls,l,v,s,a){return '<button type="button" class="igpd-kpi '+cls+'" onclick="'+a+'"><div class="l">'+l+'</div><div class="v">'+v+'</div><div class="s">'+s+'</div></button>'};
 var kpis='<div class="igpd-kpis" id="igPdSum">'+
  k("","مشاريع جارية",nAct,"من "+rows.length+" · "+nPau+" متوقف · "+nDone+" مكتمل",goCards)+
  k("","التكلفة التقديرية",SH(est),"للمشاريع الجارية والمتوقفة",goTbl)+
  k("","التكلفة الفعلية",SH(actl),est>0?P0(actl/est*100)+" من التقديري":"لا توجد تكلفة تقديرية",goTbl)+
  k(over.length?"bad":"","تجاوز ميزانية",over.length,over.length?SH(overSum)+" فوق التقديري":"لا يوجد تجاوز",goAtt)+
  k("","مستخلصات مسودة",R.draftsAll,"غير محتسبة في الأرقام",goCerts)+
  k("","مستحق تحصيله من العملاء",SH(due),"مستخلصات معتمدة غير محصلة",goCerts)+'</div>';
 var att='<div class="igpd-box" id="igPdAtt"><h3>محتاج انتباه النهارده <span class="igpd-st '+(R.att.some(function(a){return a.lv==="bad"})?"bad":R.att.length?"warn":"ok")+'">'+R.att.length+'</span></h3>'+
  (R.att.length?'<ul class="igpd-att">'+R.att.map(function(a){return '<li><span class="igpd-dot '+a.lv+'"></span><span class="t">'+a.t+'</span><button type="button" class="igpd-lnk" onclick="'+a.a+'">'+a.lb+'</button></li>'}).join("")+'</ul>':'<div class="igpd-empty">مفيش حاجة محتاجة انتباه النهارده.</div>')+
  '<div class="igpd-src">القواعد: تجاوز ميزانية · عدّى ميعاد النهاية · باقي 30 يوم أو أقل والتنفيذ أقل من 90% · التنفيذ متأخر عن المدة بأكتر من 15 نقطة · مشروع متوقف · تواريخ ناقصة · مستحق تحصيل · مسودات · عقود غير مربوطة.</div></div>';
 var cards='<div class="igpd-box" id="igPdCards"><h3>حالة المشاريع</h3>'+(rows.length?'<div class="igpd-cards">'+rows.map(function(r){
  var p=r.p,dates=(p.startDate||p.targetEndDate)?(D(p.startDate)+" ← "+D(p.targetEndDate)):"بدون تواريخ";
  return '<div class="igpd-pc '+r.lv+'"><div class="top"><div><div class="nm">'+E(p.name||"(بدون اسم)")+'</div><div class="no">'+E(p.no||"—")+' · '+dates+'</div></div><span class="igpd-st '+r.lv+'">'+(r.open?(ST_AR[r.st]||r.st)+(r.tag&&r.tag!==ST_AR[r.st]?" · "+r.tag:""):(ST_AR[r.st]||r.st))+'</span></div>'+
   bar("التنفيذ الفعلي",P0(r.exec),r.exec,"nv")+
   (r.time!==null&&r.open?bar("المدة المنقضية",P0(r.time),r.time,""):"")+
   bar("استهلاك الميزانية",SH(r.actual)+" / "+SH(r.budget)+(r.use!==null?" · "+P0(r.use):""),r.use,r.use!==null&&r.use>100?"bad":"")+
   '<div class="ft"><span>معتمد عميل '+SH(r.custWorks)+' · باطن '+SH(r.subWorks)+'</span><button type="button" class="igpd-lnk" onclick="'+r.openP+'">تفاصيل وتكاليف</button></div></div>'}).join("")+'</div>':'<div class="igpd-empty">لا توجد مشاريع بعد — حوّل مناقصة فائزة.</div>')+
  '<div class="igpd-src">التنفيذ من كميات التنفيذ الفعلي على عقود العميل (أو الباطن لو مفيش عقد عميل) · المدة من تاريخ البداية والنهاية المستهدف · الميزانية = التكلفة الفعلية المسجلة ÷ التقديرية.</div></div>';
 var tabs='<div class="igpd-tabs no-print"><button type="button" class="on" onclick="igPdTab(this,\'igPdSum\')">الملخص</button><button type="button" onclick="igPdTab(this,\'igPdAtt\')">انتباه اليوم</button><button type="button" onclick="igPdTab(this,\'igPdCards\')">المشاريع</button><button type="button" onclick="igPdTab(this,\'igPdTable\')">الجدول التفصيلي</button></div>';
 return '<div class="igpd">'+tabs+kpis+'<div class="igpd-grid">'+att+cards+'</div></div>';
}

viewConProjects=function(){
 var base=_orig.apply(this,arguments);
 var dash="";try{dash=dashHtml()}catch(e){try{console.error("igProjDash",e)}catch(_){}dash=""}
 if(!dash)return base;
 var mark='<div class="card"><div style="overflow:auto">',i=base.indexOf(mark);
 if(i<0)return dash+base;
 return base.slice(0,i)+dash+'<div id="igPdTable"></div>'+base.slice(i);
};
})();
