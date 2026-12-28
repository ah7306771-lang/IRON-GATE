/* ===== igFinView (28/12/2026): عرض قائمة الدخل والمركز المالي — تعديل شكل فقط، بدون أي تغيير في دليل الحسابات أو القيود ===== */
(function(){
  if(window.__igFinView)return;window.__igFinView=1;
  var esc=function(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})};
  var nm=function(a){return String(a&&a.account_name||"").replace(/ـ/g,"").trim()};
  var dmy=function(s){s=String(s||"").slice(0,10);var p=s.split("-");return p.length===3?p[2]+"/"+p[1]+"/"+p[0]:s};
  var WHT=/ضرائب?\s*(ال)?خصم|خصم\s*(من\s*)?المنبع/;
  var CAP=/^رأس\s*المال(\s*المدفوع)?$/;

  /* 1) إخفاء البنود الصفرية شغال من أول فتح للقوائم */
  var oS=window.glFinState;
  if(typeof oS==="function")window.glFinState=function(){var had=false;try{had=!!glState.finReports}catch(e){}var f=oS.apply(this,arguments);if(!had&&f)f.noZero=true;return f};

  /* 2) المركز المالي: ضرائب الخصم المدينة في الأصول المتداولة + حقوق الملكية 3 سطور */
  var oB=window.glFinBuildBalance;
  if(typeof oB==="function")window.glFinBuildBalance=function(L,f){
    var b=oB.apply(this,arguments);
    try{
      var C=b.C,T=C.T,rows=b.rows,kidsOf=function(a){return T.kids.get(String(a.id))||[]},sh=function(a){return glFinShort(a,kidsOf(a).length>0)};
      var parent=function(a){return a&&a.parent_id!=null&&a.parent_id!==""?T.byId.get(String(a.parent_id)):null};
      var iLiab=rows.findIndex(function(r){return r.cls==="sub"&&r.label==="الالتزامات"}),iEq=rows.findIndex(function(r){return r.cls==="sub"&&r.label==="حقوق الملكية"});
      var iAssetsRes=rows.findIndex(function(r){return r.cls==="res"&&r.label==="إجمالي الأصول"});
      /* 2-أ ضرائب الخصم */
      var moved=0;
      if(iLiab>=0&&iAssetsRes>=0){
        (glState.accounts||[]).forEach(function(a){
          if(a.account_type!=="liability"||kidsOf(a).length||!WHT.test(nm(a)))return;
          var v=C.val(a);if(!(v<-.005))return;var m=-v;
          var anc=new Set,codes=new Set,x=a,g=0;while(x&&g++<30){anc.add(String(x.id));codes.add(sh(x));x=parent(x)}
          var iL=rows.findIndex(function(r){return r.cls==="sub"&&r.label==="الالتزامات"}),iLR=rows.findIndex(function(r,i){return i>iL&&r.cls==="res"&&r.label==="إجمالي الالتزامات"});
          for(var i=iLR-1;i>iL;i--){var r=rows[i];if(/\(أرصدة مباشرة\)/.test(r.label))continue;
            var hit=r.acc?anc.has(String(r.acc.id)):(r.cls==="grp"||r.cls==="sub"||r.cls==="tot")&&r.code&&codes.has(r.code);
            if(!hit)continue;if(r.acc&&String(r.acc.id)===String(a.id)){rows.splice(i,1);iLR--;continue}
            if(r.d!=null)r.d+=m;if(r.e!=null)r.e+=m}
          if(iLR>=0&&rows[iLR].e!=null)rows[iLR].e+=m;
          var iNet=rows.findIndex(function(r){return r.cls==="net"});if(iNet>=0&&rows[iNet].e!=null)rows[iNet].e+=m;
          /* مكانها في الأصول المتداولة قبل إجمالي الأصول المتداولة */
          var ca=null;try{ca=glFinCurrentAssets(T)}catch(e){}
          var caCodes=new Set((ca&&ca.nodes||[]).map(sh)),iAR=rows.findIndex(function(r){return r.cls==="res"&&r.label==="إجمالي الأصول"});
          var iCaT=-1;for(var j=iAR-1;j>=0;j--){if(rows[j].cls==="tot"&&(caCodes.has(rows[j].code)||/متداول/.test(rows[j].label)&&!/غير/.test(rows[j].label))){iCaT=j;break}}
          var at=iCaT>=0?iCaT:iAR,lab="ضرائب خصم من المنبع (مستحقة لنا)";
          rows.splice(at,0,{cls:"grp",label:lab,code:"",d:null,e:m,chk:"",ind:0},{cls:"line",label:nm(a),code:sh(a),d:m,e:null,chk:"",ind:1,acc:a,__wht:1});
          iAR+=2;if(iCaT>=0&&rows[iCaT+2].e!=null)rows[iCaT+2].e+=m;
          if(rows[iAR]&&rows[iAR].e!=null)rows[iAR].e+=m;
          moved+=m});
        if(moved){b.assets+=moved;b.eqLiab+=moved}
      }
      /* 2-ب حقوق الملكية: رأس المال المدفوع + أرباح مرحّلة + صافي ربح السنة */
      var isCur=function(r){return r.cls==="line"&&/^صافي ربح\/خسارة السنة الحالية/.test(r.label)},isPrior=function(r){return r.cls==="line"&&/^أرباح\/خسائر سنوات سابقة/.test(r.label)},isAcc=function(r){return r.cls==="line"&&/^(صافي الربح المتراكم|صافي الخسارة المتراكمة|نتيجة متعادلة)/.test(r.label)};
      var iCur=rows.findIndex(isCur),iPrior=rows.findIndex(isPrior),iAcc=rows.findIndex(isAcc);
      if(iCur>=0&&iPrior>=0){
        var cur=rows[iCur],prior=rows[iPrior];
        var asOf=(f&&f.asOf)||"";
        cur.label=(cur.d<-.004?"صافي خسارة السنة حتى ":"صافي ربح السنة حتى ")+dmy(asOf);cur.code="";cur.ind=0;
        prior.label="أرباح (خسائر) مرحّلة من سنوات سابقة";prior.code="";prior.ind=0;
        var eqEnd=rows.findIndex(function(r,i){return i>iEq&&r.cls==="tot"&&r.label==="إجمالي حقوق الملكية"});
        var hasCap=false;for(var k=iEq+1;k<eqEnd;k++){var rr=rows[k];if(rr.acc&&CAP.test(nm(rr.acc))&&Math.abs(rr.d||rr.e||0)>.004)hasCap=true;if(!rr.acc&&CAP.test(rr.label)&&Math.abs(rr.d||rr.e||0)>.004)hasCap=true}
        var drop=[iCur,iPrior].concat(iAcc>=0?[iAcc]:[]).sort(function(a,b){return b-a});drop.forEach(function(i){rows.splice(i,1)});
        eqEnd=rows.findIndex(function(r,i){return i>iEq&&r.cls==="tot"&&r.label==="إجمالي حقوق الملكية"});
        var add=[];
        if(!hasCap){var cv=0;(glState.accounts||[]).forEach(function(a){if(a.account_type!=="equity"||!CAP.test(nm(a)))return;var p=parent(a),g2=0,top=true;while(p&&g2++<30){if(CAP.test(nm(p))){top=false;break}p=parent(p)}if(top)cv+=C.val(a)});add.push({cls:"line",label:"رأس المال المدفوع",code:"",d:cv,e:null,chk:"",ind:0})}
        add.push(prior,cur);
        Array.prototype.splice.apply(rows,[eqEnd,0].concat(add));
      }
    }catch(e){console.warn("igFinView المركز المالي:",e)}
    return b};

  /* 3) قائمة الدخل: سطر الضريبة مختصر، إشارة إجمالي المصروفات زي التكلفة، بدون علامة ▲ في عمود الكود */
  var oI=window.glFinBuildIncome;
  if(typeof oI==="function")window.glFinBuildIncome=function(L,f){
    var b=oI.apply(this,arguments);
    try{b.rows.forEach(function(r){
      if(r.cls==="line"&&/^\(يطرح\) ضريبة الدخل/.test(r.label)){r.label="(يطرح) ضريبة الدخل";r.code="";if(r.d!=null&&Math.abs(r.d)>.004)r.d=-Math.abs(r.d)}
      if(r.cls==="tot"&&r.label==="إجمالي المصروفات"&&r.e!=null)r.e=-r.e;
      if(r.cls==="net")r.code="";
    })}catch(e){console.warn("igFinView قائمة الدخل:",e)}
    return b};

  /* 4) هيدر قائمة الدخل زي المركز المالي: الشركة، اسم القائمة، الفترة، العملة */
  var oP=window.glFinPage;
  if(typeof oP==="function")window.glFinPage=function(kind,f,rows,title){
    var h=oP.apply(this,arguments);if(kind!=="income")return h;
    try{
      h=h.replace("<th>البيــــان</th>","<th>البيان</th>").replace("<th>جزئـــي</th>","<th>جزئي</th>").replace("<th>إجمــالي</th>","<th>إجمالي</th>");
      var t=String(title||""),m=t.match(/^(.*?)\s*عن الفترة\s*(.+)$/),tt=m?m[1]:t,per=m?"عن الفترة "+m[2]:"";
      h=h.replace('<div class="fx-ttl">'+esc(t)+'</div>','<div class="fx-mid"><div class="fx-ttl">'+esc(tt)+'</div>'+(per?'<div class="fx-asof">'+esc(per)+'</div>':"")+'<div class="fx-cur">(المبالغ بالجنيه المصري)</div></div>');
    }catch(e){}
    return h};

  /* 5) تنسيق: هيدر قائمة الدخل + لوجو صغير على الموبايل + المركز المالي في صفحة واحدة */
  var IS=".fx-k-income .fx-banner:not(#_){flex-direction:column!important;align-items:center!important;justify-content:center!important;text-align:center!important;gap:2px!important;padding:12px 16px 10px!important}"
  +".fx-k-income .fx-banner:has(.fx-logo):not(#_){padding-left:16px!important;padding-right:16px!important}"
  +".fx-k-income .fx-co:not(#_){font-size:15px!important;font-weight:900!important;color:#fff!important;order:1}"
  +".fx-k-income .fx-mid{order:2;display:flex;flex-direction:column;align-items:center;gap:1px}"
  +".fx-k-income .fx-ttl:not(#_){font-size:19px!important;font-weight:900!important;padding:0!important;margin:0!important}"
  +".fx-k-income .fx-asof{font-size:13px;font-weight:800;color:#fff}.fx-k-income .fx-cur{font-size:11.5px;font-weight:700;color:#cbd5e1}"
  +".fx-k-income .fx-tbl tr.fx-res td.fx-n:not(:empty):not(#_),.fx-k-income .fx-tbl tr.fx-net td.fx-n:not(:empty):not(#_){border-top:2px solid #0f2a52!important}"
  +".fx-k-income .fx-tbl tr.fx-net td.fx-n:not(:empty):not(#_){border-bottom:4px double #0f2a52!important;font-weight:900!important}"
  +".fx-k-income .fx-tbl tr.fx-res td.l:not(#_),.fx-k-income .fx-tbl tr.fx-net td.l:not(#_),.fx-k-income .fx-tbl tr.fx-tot td.l:not(#_){font-weight:900!important}"
  +"@media print{.fx-k-income .fx-tbl td:not(#_){padding:4px 6px!important;font-size:12.5px!important}.fx-k-income .fx-tbl th:not(#_){font-size:12.5px!important}"
  +".fx-k-balance .fx-tbl td:not(#_#_){padding:2px 6px!important;font-size:11.5px!important;line-height:1.35!important}.fx-k-balance .fx-tbl tr.fx-gap td:not(#_#_){padding:0!important;height:6px!important}}";
  var MOB="html.igmx body #app #content.igs-gl:not(#_#_#_#_#_#_#_#_#_#_#_#_#_#_) .fx-card .fx-banner>img.fx-logo{height:40px!important;width:auto!important;max-width:110px!important;object-fit:contain!important;display:block!important;margin:0 auto 6px!important;float:none!important}"
  +"@media (max-width:760px){.fx-card .fx-banner>img.fx-logo:not(#_#_#_){position:static!important;transform:none!important;height:40px!important;width:auto!important;max-width:110px!important;margin:0 auto 6px!important}}";
  var oC=window.glFinCss;
  if(typeof oC==="function")window.glFinCss=function(){var c=oC.apply(this,arguments),j=c.lastIndexOf("</style>");return j<0?c+"<style>"+IS+"</style>":c.slice(0,j)+IS+c.slice(j)};
  try{var st=document.createElement("style");st.id="igFinViewCss";st.textContent=MOB;document.head.appendChild(st)}catch(e){}

  /* 6) طباعة و PDF قائمة الدخل: A4 طولي برقم الصفحة زي المركز المالي (بدون هيدر مكرر) */
  var PG='@page{size:A4 portrait;margin:9mm 8mm 13mm;@bottom-center{content:"صفحة " counter(page) " من " counter(pages);font:700 10px Cairo,Tahoma,Arial,sans-serif;color:#475569}}';
  var oPr=window.glFinPrint;
  window.glFinPrint=function(kind){
    if(kind!=="income"&&typeof oPr==="function")return oPr.apply(this,arguments);
    var o=document.getElementById("glFinOutput");if(!o)return toast("اضغط «عرض التقرير» وانتظر التحميل ثم اطبع","err");
    var w=window.open("","_blank");if(!w)return toast("اسمح بالنوافذ المنبثقة للطباعة","err");
    var title=(window._glFinCurrent&&window._glFinCurrent.title)||"قائمة الدخل";
    w.document.write(igPrintEnh('<html dir="rtl"><head><meta charset="utf-8"><title>'+esc(title)+'</title><style>'+PG+'body{font-family:Cairo,CairoEmb,Segoe\\ UI,Tahoma,Arial,sans-serif;margin:0;color:#111;-webkit-print-color-adjust:exact;print-color-adjust:exact}.fx-card{border:0!important;border-radius:0!important;box-shadow:none!important;max-width:none!important}.fx-tbl{min-width:0!important;width:100%!important}.fx-scroll{overflow:visible!important}thead{display:table-header-group}tr{page-break-inside:avoid;break-inside:avoid}</style></head><body>'+o.outerHTML.replace(' id="glFinOutput"',"")+'</body></html>'));
    w.document.close();w.focus();setTimeout(function(){w.print()},400)};
  var oPdf=window.glFinPdf;
  window.glFinPdf=function(kind){
    if(kind!=="income"&&typeof oPdf==="function")return oPdf.apply(this,arguments);
    var o=document.getElementById("glFinOutput");if(!o)return toast("اضغط «عرض التقرير» وانتظر التحميل ثم حمّل PDF","err");
    var t=(window._glFinCurrent&&window._glFinCurrent.title)||"قائمة الدخل";
    return igPreviewPdf('<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>'+esc(t)+"</title>"+glFinCss()+'<style>'+PG+'</style></head><body data-pdf-portrait="1" style="margin:0;font-family:Cairo,CairoEmb,Segoe\\ UI,Tahoma,Arial,sans-serif">'+o.outerHTML+"</body></html>","Income_Statement_"+(new Date).toISOString().slice(0,10),t)};
})();
