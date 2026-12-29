/* igBkPdf — كشف حساب البنك: لوجو الشركة فوق في الطباعة + PDF نصي (خط Cairo مدمج) بدل الصورة */
(function(){
  if(typeof bkStmtPrintPieces!=="function"||typeof treasuryStmtAction!=="function")return;
  var esc=typeof escapeHtml==="function"?escapeHtml:function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
  /* حرف «ئ» كان ناقص من جدول تشكيل الحروف في مولد الـ PDF النصي فكانت «دائن» بتطلع مقطّعة */
  try{if(typeof IG_AR_FORMS==="object"&&IG_AR_FORMS&&!IG_AR_FORMS["\u0626"])IG_AR_FORMS["\u0626"]=["\u0626","\uFE8A","\uFE8B","\uFE8C"]}catch(e){}
  var LAST={};window.__igBkPdfLast=LAST;
  function logoSrc(){try{if(typeof glAcLogoSrc==="function"){var a=glAcLogoSrc();if(a)return a}}catch(e){}try{var im=document.querySelector("aside .brand img");if(im&&im.src)return im.src}catch(e){}return""}
  var FONT_CSS=null;
  function fontCss(){
    if(FONT_CSS!==null)return FONT_CSS;var out=[];
    try{Array.prototype.forEach.call(document.styleSheets,function(sh){var rs;try{rs=sh.cssRules}catch(e){return}if(!rs)return;Array.prototype.forEach.call(rs,function(r){if(r.type===5&&/CairoEmb/.test(r.style&&r.style.getPropertyValue("font-family")||r.cssText.slice(0,120)))out.push(r.cssText)})})}catch(e){}
    FONT_CSS=out.join("\n");return FONT_CSS}
  /* الهيدر: لوجو + العنوان يمين، اسم الشركة والتاريخ شمال — وخط أوضح شوية للجدول */
  var EXTRA_CSS=".hd{padding:7px 12px;min-height:21mm}"+
    ".hd .hl{display:flex;align-items:center;gap:10px;min-width:0}"+
    ".hd .lg{flex:0 0 auto;width:17mm;height:17mm;border-radius:50%;background:#fff;border:2px solid #d4a017;display:flex;align-items:center;justify-content:center;overflow:hidden}"+
    ".hd .lg img{max-width:88%;max-height:88%;object-fit:contain;display:block}"+
    ".hd .t{font-size:14px}.hd .e{font-size:8px;margin-top:2px}.hd .co{font-size:10px;color:#e2e8f0}.hd .co b{display:block;color:#f5c453;font-size:11.5px;font-weight:900}"+
    "td:last-child,th:last-child{white-space:nowrap}th,td{font-size:8.4px;padding:3px 2px;color:#111827}thead th{font-size:8.4px}.chip{font-size:8.6px}.kpi{font-size:8.6px}.kpi b{font-size:9.6px}"+
    ".dt small,.cd small{font-size:6.8px}"+
    "@media screen{.pg{width:210mm!important;min-width:210mm!important;max-width:none!important;margin:0 auto}}";
  if(typeof BK_PRINT_CSS==="string"&&BK_PRINT_CSS.indexOf(".hd .hl")<0)BK_PRINT_CSS=BK_PRINT_CSS+EXTRA_CSS;
  var _origDoc=typeof bkStmtPrintDoc==="function"?bkStmtPrintDoc:null;
  if(_origDoc){window.bkStmtPrintDoc=async function(ctx,bk){var h=await _origDoc(ctx,bk);try{var fc=fontCss();if(fc&&h&&h.indexOf("<style>")>0)h=h.replace("<style>","<style>"+fc+"\n")}catch(e){}return h}}
  var _orig=bkStmtPrintPieces;
  window.bkStmtPrintPieces=function(ctx,bk){
    var P=_orig(ctx,bk);
    try{
      var lg=logoSrc(),co=P.co||"";
      var nh='<div class="hd"><div class="hl">'+(lg?'<span class="lg"><img src="'+esc(lg)+'" alt=""></span>':"")+'<div><div class="t">'+esc("كشف حساب بنك")+" — "+esc(ctx.item.name||"")+'</div><div class="e">BANK ACCOUNT STATEMENT</div></div></div>'+
        '<div class="co"><b>'+esc(co)+"</b>"+esc(bkDmy(String(new Date().toISOString()).slice(0,10))||String(P.stamp||"").slice(0,10))+"</div></div>";
      var k=P.hd.indexOf('<div class="chips">');
      P.hd=nh+(k>=0?P.hd.slice(k):"");
      P.colg='<colgroup><col style="width:3.5%"><col style="width:9.5%"><col style="width:9.5%"><col style="width:13%"><col style="width:24%"><col style="width:9.5%"><col style="width:9.5%"><col style="width:10.5%"><col style="width:4.5%"><col style="width:6.5%"></colgroup>';
      LAST[String(ctx.item&&ctx.item.code)]={ctx:ctx,P:P,at:Date.now()};
    }catch(e){console.error("igBkPdf header",e)}
    return P};
  /* نسخة مسطحة من الكشف لمولد الـ PDF النصي (جدول واحد + ملخص + توقيعات) */
  function flatPage(L,multi){
    var ctx=L.ctx,P=L.P,M=treasuryStmtMoney,nat=treasuryStmtNat;
    var box=document.createElement("div");
    box.innerHTML="<table>"+P.thead+"<tbody>"+P.opRow+P.rows.join("")+"</tbody>"+P.tfoot+"</table>";
    Array.prototype.forEach.call(box.querySelectorAll("td.cd"),function(td){var b=td.querySelector("b"),s=td.querySelector("small");var a=b?b.textContent.trim():"",c=s?s.textContent.trim():"";td.textContent=a&&a!=="—"?(c&&c!=="—"&&c!==a?a+" / "+c:a):(c||"—")});
    Array.prototype.forEach.call(box.querySelectorAll("td.dt"),function(td){var s=td.querySelector("small");if(s){var v=s.textContent.trim();s.remove();td.textContent=td.textContent.trim()+(v?" ("+v+")":"")}});
    Array.prototype.forEach.call(box.querySelectorAll("th"),function(th){if(/البيان/.test(th.textContent))th.setAttribute("data-pdf-al","r")});
    var chips=["الحساب: "+ctx.item.code+" — "+(ctx.item.name||""),"الفترة: من "+bkDmy(ctx.f.from||"البداية")+" إلى "+bkDmy(ctx.f.to||"النهاية")];
    if(ctx.f.direction&&ctx.f.direction!=="all")chips.push("الحركة: "+(ctx.f.direction==="in"?"وارد فقط":"منصرف فقط"));
    if(ctx.f.q)chips.push("بحث: "+ctx.f.q);
    var kp=function(l,v,c,red){return'<div class="kpi" style="border-right:3px solid '+c+'"'+(red?" data-pdf-red":"")+'><span class="lbl">'+esc(l)+'</span><span class="val">'+esc(v)+"</span></div>"};
    var kpis=multi?"":'<div class="kpis">'+kp("أول المدة",M(Math.abs(ctx.open))+" "+nat(ctx.open),"#1e40af",ctx.open<-.004)+kp("وارد",M(ctx.incoming),"#15803d")+kp("منصرف",M(ctx.outgoing),"#b91c1c",true)+kp("الرصيد الختامي",M(Math.abs(ctx.closing))+" "+nat(ctx.closing),"#0f2a52",ctx.closing<-.004)+(ctx.gl&&ctx.gl.available?kp("الرصيد GL",M(ctx.gl.closing),"#64748b"):"")+"</div>";
    return{info:chips.join(" · "),html:'<div data-share-page="1">'+(multi?'<h3 class="inf">'+esc(chips.join(" · "))+"</h3>":"")+kpis+box.innerHTML+"</div>"}}
  function flatDoc(list,title){
    var multi=list.length>1,pages=list.map(function(L){return flatPage(L,multi)});
    if(multi){
      var M=treasuryStmtMoney,nat=treasuryStmtNat,T={o:0,i:0,u:0,c:0};
      var bal=function(v){return'<td class="n'+(v<-.004?" r":"")+'">'+M(Math.abs(v))+"</td><td"+(nat(v)==="دائن"?' class="r"':"")+">"+nat(v)+"</td>"};
      var rows=list.map(function(L,i){var x=L.ctx;T.o+=x.open;T.i+=x.incoming;T.u+=x.outgoing;T.c+=x.closing;return"<tr><td>"+(i+1)+"</td><td>"+esc(x.item.code)+'</td><td class="d">'+esc(x.item.name||"")+"</td>"+bal(x.open)+'<td class="n g">'+M(x.incoming)+'</td><td class="n r">'+M(x.outgoing)+"</td>"+bal(x.closing)+"</tr>"}).join("");
      var lblT="إجمالي كل البنوك ("+list.length+")";
      pages.push({html:'<div data-share-page="1"><h3 class="inf">'+esc(lblT+" · الفترة: من "+(bkDmy(list[0].ctx.f.from)||"البداية")+" إلى "+(bkDmy(list[0].ctx.f.to)||"النهاية"))+'</h3><table><thead><tr><th>م</th><th>الكود</th><th data-pdf-al="r">البنك</th><th>أول المدة</th><th>الحالة</th><th>وارد</th><th>منصرف</th><th>الرصيد الختامي</th><th>الحالة</th></tr></thead><tbody>'+rows+'</tbody><tfoot><tr><td colspan="3">'+esc(lblT)+"</td>"+bal(T.o)+'<td class="n g">'+M(T.i)+'</td><td class="n r">'+M(T.u)+"</td>"+bal(T.c)+"</tr></tfoot></table></div>"})}
    var cur=(state&&state.settings&&state.settings.currency)||"ج.م";
    var css=fontCss()+'\nbody{font-family:CairoEmb,Cairo,Tahoma,Arial;direction:rtl;margin:0;padding:10px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #cbd5e1;padding:3px;font-size:12px}td.n{font-weight:800}td.g{color:#15803d}td.r{color:#b91c1c}tfoot td{font-weight:900;background:#eef2f7}tr.op td{font-weight:800;background:#eff6ff}.kpis{display:flex;gap:6px}.kpi{padding:4px 8px;background:#fff}';
    var t=multi?"كشوف حساب البنوك ("+list.length+")":"كشف حساب بنك — "+(list[0].ctx.item.name||"");
    return'<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>'+esc(t)+"</title><style>"+css+"</style></head>"+
      '<body data-pdf-portrait="1" data-cell-wrap="1" data-report-title="'+esc(t)+'"'+(multi?"":' data-report-info="'+esc(pages[0].info)+'"')+' data-signs="المحاسب|المدير المالي|المدير العام" data-report-currency="'+esc(cur)+'">'+pages.map(function(p){return p.html}).join("")+"</body></html>"}
  /* كل بناء جديد للكشف يمسح النسخة القديمة عشان الـ PDF ما ياخدش فلتر قديم */
  if(typeof treasuryStmtBuild==="function"){var _origBuild=treasuryStmtBuild;window.treasuryStmtBuild=function(kind,item){try{if(kind==="bank"&&item)delete LAST[String(item.code)]}catch(e){}return _origBuild.apply(this,arguments)}}
  var _origAct=treasuryStmtAction;
  window.treasuryStmtAction=function(kind,action){
    try{
      if(kind==="bank"&&(action==="print"||action==="share")&&typeof igHtmlStringToVectorPdf==="function"&&typeof openReportPreview==="function"){
        var d=treasuryStmtCache[kind];
        if(d&&d.printReports&&d.printReports.length&&d.items&&d.items.length){
          var list=d.items.map(function(it){return LAST[String(it.code)]}).filter(Boolean);
          if(list.length===d.items.length){
            var multi=d.reports.length>1,item=d.items[0],day=(new Date).toISOString().slice(0,10);
            var html=treasuryStmtCombine(d.printReports,d.title);
            var base=igSafeFileName(multi?"كشوف_حساب_بنوك_"+day:"كشف_حساب_بنك_"+item.code+"_"+day);
            var flat=flatDoc(list,d.title||"كشف حساب بنك");
            openReportPreview(html,d.title,igArToLatin(d.title)||base,function(){return igHtmlStringToVectorPdf(flat)});
            return}}}
    }catch(e){console.error("igBkPdf action",e)}
    return _origAct.apply(this,arguments)};
})();
