
(function(){
  if(window.__igAcx2) return; window.__igAcx2=1;
  if(typeof GL_MINI==="undefined"||!GL_MINI.acx) return;
  var M=GL_MINI.acx;
  var esc=function(v){return glEsc(v==null?"":v);};
  var N=function(v){return glMiniN(v);};
  var Z=function(v){return Math.abs(Number(v)||0)<.005;};
  var TYPES={any:"كل الحسابات",expense:"مصروفات",revenue:"إيرادات",all:"مصروفات وإيرادات"};
  var ccRe1=/\s*—\s*\[مركز:\s*([^\]]+)\]\s*$/, ccRe2=/^\[مركز:\s*([^\]]+)\]\s*$/;

  // Range test on hierarchical codes: from <= code, and code <= to (or code is under "to").
  function inRange(code,from,to,trimZeros){
    code=String(code||""); from=String(from||""); to=String(to||"");
    if(from&&code<from) return false;
    if(to&&code>to){
      var p=trimZeros?to.replace(/0+$/,""):to;
      if(!p||!code.startsWith(p)) return false;
    }
    return true;
  }
  function cenList(){ return (glState.centers||[]).slice().sort(function(a,b){return String(a.center_code).localeCompare(String(b.center_code),"en",{numeric:true});}).map(function(c){return {code:String(c.center_code||""),name:String(c.center_name||"")};}); }
  window.__igAcxCenList=cenList;
  function viewLbl(v){ return v==="det"?"تفصيلي":"إجمالي"; }

  M.title="تحليل الحسابات على مراكز التكلفة";
  M.sub="كل حساب ومعاه تفاصيل مراكز التكلفة: إجمالي لكل مركز، أو تفصيلي بالقيد والتاريخ";
  M.hint="حدد الفترة والحسابات ومراكز التكلفة وطريقة العرض ثم اضغط «تنفيذ التقرير»";
  M.note="* المصدر: القيود المُرحّلة. السطور اللي مالهاش مركز تكلفة بتدخل في إجمالي الحساب.";
  M.def=function(){ var t=glDate(); return {from:t.slice(0,4)+"-01-01",to:t,type:"any",view:"sum",accFrom:"",accTo:"",cFrom:"",cTo:""}; };
  M.sum=function(f){
    var p=[viewLbl(f.view), glMiniRange(f)];
    if(f.accFrom||f.accTo) p.push("حسابات "+(f.accFrom||"أول")+" ← "+(f.accTo||"آخر"));
    if(f.cFrom||f.cTo) p.push("مراكز "+(f.cFrom||"أول")+" ← "+(f.cTo||"آخر"));
    return p.join(" · ");
  };
  M.fields=function(f,k){
    var sel=function(id,cur,opts){return '<select class="input" id="glM_'+k+'_'+id+'" onchange="glMiniSave(\''+k+'\')">'+opts.map(function(o){return '<option value="'+o[0]+'" '+(cur===o[0]?"selected":"")+'>'+o[1]+'</option>';}).join("")+'</select>';};
    return glMiniDateF(k,f)
      +'<div class="gltb-fld"><span>من حساب</span>'+igApHtml("glM_"+k+"_af",f.accFrom||"",{ph:"فارغ = من أول حساب",list:function(){return glMiniAccList();},onpick:function(c){f.accFrom=c;glMiniSave(k);}})+'</div>'
      +'<div class="gltb-fld"><span>إلى حساب</span>'+igApHtml("glM_"+k+"_at",f.accTo||"",{ph:"فارغ = إلى آخر حساب",list:function(){return glMiniAccList();},onpick:function(c){f.accTo=c;glMiniSave(k);}})+'</div>'
      +'<div class="gltb-fld"><span>من مركز تكلفة</span>'+igApHtml("glM_"+k+"_cf",f.cFrom||"",{ph:"فارغ = من أول مركز",list:cenList,onpick:function(c){f.cFrom=c;glMiniSave(k);}})+'</div>'
      +'<div class="gltb-fld"><span>إلى مركز تكلفة</span>'+igApHtml("glM_"+k+"_ct",f.cTo||"",{ph:"فارغ = إلى آخر مركز",list:cenList,onpick:function(c){f.cTo=c;glMiniSave(k);}})+'</div>'
      +'<div class="gltb-fld"><span>نوع الحسابات</span>'+sel("type",f.type||"any",[["any","كل الحسابات"],["expense","مصروفات"],["revenue","إيرادات"],["all","مصروفات وإيرادات"]])+'</div>'
      +'<div class="gltb-fld"><span>طريقة العرض</span>'+sel("view",f.view||"sum",[["sum","إجمالي (مجمّع على المركز)"],["det","تفصيلي (بالقيد والتاريخ)"]])+'</div>';
  };
  M.save=function(f,g){
    glMiniDateS(f,g);
    var t=g("type"); if(t) f.type=t.value||"any";
    var v=g("view"); if(v) f.view=v.value||"sum";
    if(!f.view) f.view="sum"; if(!f.type) f.type="any";
  };

  M.build=function(f){
    if(!f.from||!f.to||f.from>f.to){ toast("راجع تاريخ البداية والنهاية","err"); return null; }
    var accFrom=String(f.accFrom||""), accTo=String(f.accTo||""), cFrom=String(f.cFrom||""), cTo=String(f.cTo||"");
    if(accFrom&&accTo&&accFrom>accTo&&!accFrom.startsWith(accTo)){ toast("«من حساب» أكبر من «إلى حساب»","err"); return null; }
    if(cFrom&&cTo&&cFrom>cTo&&!cFrom.startsWith(cTo.replace(/0+$/,""))){ toast("«من مركز» أكبر من «إلى مركز»","err"); return null; }
    var cFilter=!!(cFrom||cTo);
    var acc={}; (glState.accounts||[]).forEach(function(a){acc[a.id]=a;});
    var cById={}, byName={};
    (glState.centers||[]).forEach(function(c){ cById[c.id]=c; var n=String(c.center_name||"").trim(); (byName[n]=byName[n]||[]).push(c); });
    var ed={}; (glState.entries||[]).forEach(function(e){ if(e.status!=="posted") return; var d=String(e.entry_date||"").slice(0,10); if(d>=f.from&&d<=f.to) ed[e.id]=e; });
    var typeOk=function(a){ var t=f.type||"any"; if(t==="any") return true; if(t==="all") return a.account_type==="expense"||a.account_type==="revenue"; return a.account_type===t; };
    var nat=function(a){ return (a.account_type==="asset"||a.account_type==="expense")?1:-1; };
    var map={}, seen={};
    (glState.lines||[]).forEach(function(l){
      var e=ed[l.entry_id]; if(!e) return;
      if(l.id!=null){ var lk=String(l.id); if(seen[lk]) return; seen[lk]=1; }
      var a=acc[l.account_id]; if(!a||!typeOk(a)) return;
      if(!inRange(a.account_code,accFrom,accTo,false)) return;
      var desc=String(l.description||""), mm=desc.match(ccRe1)||desc.match(ccRe2);
      var cid=l.cost_center_id||l.cost_center_1_id, c=cid?cById[cid]:null;
      if(!c&&mm){ var arr=byName[mm[1].trim()]; if(arr&&arr.length) c=arr[0]; }
      var clean=desc.replace(ccRe1,"").replace(ccRe2,"").trim()||String(e.description||"");
      var dr=Number(l.debit||0), cr=Number(l.credit||0), v=nat(a)*(dr-cr);
      var inC=c?inRange(c.center_code,cFrom,cTo,true):!cFilter;
      var r=map[a.id]||(map[a.id]={a:a,cc:{},none:{dr:0,cr:0,v:0},out:{dr:0,cr:0,v:0},in:{dr:0,cr:0,v:0},all:{dr:0,cr:0,v:0},lines:[]});
      r.all.dr+=dr; r.all.cr+=cr; r.all.v+=v;
      if(!inC){ r.out.dr+=dr; r.out.cr+=cr; r.out.v+=v; return; }
      r.in.dr+=dr; r.in.cr+=cr; r.in.v+=v;
      if(c){ var x=r.cc[c.id]||(r.cc[c.id]={c:c,dr:0,cr:0,v:0,n:0}); x.dr+=dr; x.cr+=cr; x.v+=v; x.n++; }
      else { r.none.dr+=dr; r.none.cr+=cr; r.none.v+=v; }
      r.lines.push({date:String(e.entry_date||"").slice(0,10),no:e.entry_no,desc:clean,c:c,dr:dr,cr:cr,v:v,ln:Number(l.line_no||0)});
    });
    var byCode=function(x,y){return String(x).localeCompare(String(y),"en",{numeric:true});};
    var list=Object.keys(map).map(function(k){return map[k];}).filter(function(r){ return r.lines.length&&!(Z(r.in.dr)&&Z(r.in.cr)); })
      .sort(function(x,y){return byCode(x.a.account_code,y.a.account_code);});
    list.forEach(function(r){
      r.ccList=Object.keys(r.cc).map(function(k){return r.cc[k];}).sort(function(x,y){return byCode(x.c.center_code,y.c.center_code);});
      r.ccTotal=r.ccList.reduce(function(s,x){return s+x.v;},0);
      r.lines.sort(function(x,y){ return x.date<y.date?-1:x.date>y.date?1:(byCode(x.no||"",y.no||"")||(x.ln-y.ln)); });
    });
    var tot={dr:0,cr:0,v:0,cc:0};
    list.forEach(function(r){ tot.dr+=r.in.dr; tot.cr+=r.in.cr; tot.v+=r.in.v; tot.cc+=r.ccTotal; });
    return {f:f,list:list,tot:tot,cFilter:cFilter,oneType:f.type==="expense"||f.type==="revenue"};
  };

  var CSS='<style>'
    +'.acx-acc{margin:0 0 14px;border:1px solid #e5d7b1;border-radius:10px;overflow:hidden;background:#fff}'
    +'.acx-acc h3.acx-hd,.glmini .acx-acc h3.acx-hd{display:flex;align-items:center;gap:10px;margin:0;padding:8px 12px;background:linear-gradient(135deg,#fef9e7,#fdf0c4);border-bottom:2px solid #d4a017;font-weight:900;color:#0f2a52;font-size:13px;break-after:avoid;page-break-after:avoid}'
    +'.acx-hd .cd{direction:ltr;unicode-bidi:isolate;background:#0f2a52;color:#fff;border-radius:6px;padding:2px 9px;font-size:12px}'
    +'.acx-hd .tt{margin-inline-start:auto;font-size:12px;color:#92400e}'
    +'.acx-acc table{width:100%;border-collapse:collapse;margin:0}.acx-acc th{background:#f8fafc;color:#334155;font-size:11px}'
    +'.acx-acc td,.acx-acc th{border:1px solid #e5e7eb;padding:4px 8px}.acx-acc td.c{direction:ltr;unicode-bidi:isolate;text-align:center;white-space:nowrap}'
    +'.acx-acc td.m{text-align:left;direction:ltr;font-variant-numeric:tabular-nums;white-space:nowrap}'
    +'.acx-acc tr.sub td{background:#fff8e1;font-weight:800}.acx-acc tr.nocc td{background:#f8fafc;color:#475569;font-style:italic}'
    +'.acx-acc tr.acct td{background:#0f2a52;color:#fff;font-weight:900}'
    +'.acx-cc{margin:8px 10px 10px;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden}'
    +'.acx-acc h4.acx-cch,.glmini .acx-acc h4.acx-cch{display:flex;gap:8px;align-items:center;margin:0;padding:6px 10px;background:#f1f5f9;border-bottom:1px solid #cbd5e1;font-weight:800;color:#334155;font-size:12px;break-after:avoid;page-break-after:avoid}'
    +'.acx-acc h4.acx-tot,.glmini .acx-acc h4.acx-tot{margin:8px 10px 0;border:1px solid #e5d7b1;border-bottom:0;border-radius:8px 8px 0 0;background:#fff8e1;color:#92400e}'
    +'.acx-tbl{margin:0 10px 10px!important;width:calc(100% - 20px)!important}'
    +'.acx-cch .cd{direction:ltr;unicode-bidi:isolate;background:#fef3c7;color:#92400e;border-radius:5px;padding:1px 8px}.acx-cch .tt{margin-inline-start:auto;font-weight:700;color:#64748b}'
    +'.acx-pa{display:none}'
    +'.acx-grand{width:100%;margin-top:8px;border:2px solid #0f2a52;border-collapse:collapse}.acx-grand td{padding:6px 10px;font-weight:900;border:1px solid #cbd5e1}.acx-grand td.m{text-align:left;direction:ltr;font-variant-numeric:tabular-nums}'
    +'h4.acx-gh,.glmini h4.acx-gh{margin:12px 0 4px;color:#0f2a52;font-size:13px}'
    +'</style>';

  function ccName(c){ return c?String(c.center_name||""):""; }
  function accTag(r){ return '<span class="acx-pa">'+esc(r.a.account_code)+' '+esc(r.a.account_name)+' · </span>'; }
  function keep(n){ return n<=18?" keep":""; }
  function sumBody(d){
    return d.list.map(function(r){
      var rows=r.ccList.map(function(x){ return '<tr><td class="c">'+esc(x.c.center_code)+'</td><td class="nm">'+esc(ccName(x.c))+'</td>'+glMiniNum(x.v)+'</tr>'; }).join("");
      if(!r.ccList.length) rows='<tr><td colspan="3" style="text-align:center;color:#64748b">لا توجد حركات على مراكز تكلفة</td></tr>';
      var none=Z(r.none.v)&&Z(r.none.dr)&&Z(r.none.cr)?"":'<tr class="nocc"><td class="c">—</td><td>بدون مركز تكلفة</td>'+glMiniNum(r.none.v)+'</tr>';
      var out=d.cFilter&&!(Z(r.out.dr)&&Z(r.out.cr))?'<tr class="nocc"><td class="c">—</td><td>خارج مدى المراكز المختار أو بدون مركز</td>'+glMiniNum(r.out.v)+'</tr>':"";
      return '<div class="acx-acc'+keep(r.ccList.length+4)+'"><h3 class="acx-hd"><span class="cd">'+esc(r.a.account_code)+'</span><span class="nm">'+esc(r.a.account_name)+'</span><span class="tt">الإجمالي على مستوى الحساب: '+N(r.all.v)+'</span></h3>'
        +'<table><thead><tr><th style="width:24%">رقم مركز التكلفة</th><th>اسم مركز التكلفة</th><th style="width:24%">القيمة</th></tr></thead><tbody>'+rows+'</tbody><tfoot>'
        +'<tr class="sub"><td colspan="2">الإجماليات على مراكز التكلفة</td><td class="m">'+N(r.ccTotal)+'</td></tr>'
        +none+out
        +'<tr class="acct"><td colspan="2">الإجمالي على مستوى الحساب</td><td class="m">'+N(r.all.v)+'</td></tr></tfoot></table></div>';
    }).join("");
  }
  function groups(r){
    var g={}, order=[];
    r.lines.forEach(function(x){ var k=x.c?String(x.c.id):"__none"; if(!g[k]){ g[k]={c:x.c,lines:[],v:0,dr:0,cr:0}; order.push(k); } var o=g[k]; o.lines.push(x); o.v+=x.v; o.dr+=x.dr; o.cr+=x.cr; });
    return order.map(function(k){return g[k];}).sort(function(a,b){ if(!a.c) return 1; if(!b.c) return -1; return String(a.c.center_code).localeCompare(String(b.c.center_code),"en",{numeric:true}); });
  }
  function detBody(d){
    return d.list.map(function(r){
      var gs=groups(r).map(function(g){
        var rows=g.lines.map(function(x){ return '<tr><td class="c">'+esc(typeof glAcDmy==="function"?glAcDmy(x.date):x.date)+'</td><td class="c">'+esc(x.no||"")+'</td><td>'+esc(x.desc)+'</td>'+glMiniNum(x.v)+'</tr>'; }).join("");
        return '<div class="acx-cc'+keep(g.lines.length)+'"><h4 class="acx-cch">'+accTag(r)+'<span class="cd">'+esc(g.c?g.c.center_code:"—")+'</span><span>'+esc(g.c?ccName(g.c):"بدون مركز تكلفة")+'</span><span class="tt">عدد السطور: '+g.lines.length+'</span></h4>'
          +'<table><thead><tr><th style="width:15%">التاريخ</th><th style="width:13%">رقم القيد</th><th>الشرح</th><th style="width:20%">القيمة</th></tr></thead><tbody>'+rows+'</tbody>'
          +'<tfoot><tr class="sub"><td colspan="3">إجمالي مركز التكلفة'+(g.c?' '+esc(g.c.center_code):'')+'</td><td class="m">'+N(g.v)+'</td></tr></tfoot></table></div>';
      }).join("");
      var out=d.cFilter&&!(Z(r.out.dr)&&Z(r.out.cr))?'<tr class="nocc"><td>خارج مدى المراكز المختار أو بدون مركز</td><td class="m">'+N(r.out.v)+'</td></tr>':"";
      return '<div class="acx-acc"><h3 class="acx-hd"><span class="cd">'+esc(r.a.account_code)+'</span><span class="nm">'+esc(r.a.account_name)+'</span><span class="tt">الإجمالي على مستوى الحساب: '+N(r.all.v)+'</span></h3>'
        +gs
        +'<div class="keep"><h4 class="acx-cch acx-tot">إجماليات الحساب <span class="cd">'+esc(r.a.account_code)+'</span> '+esc(r.a.account_name)+'</h4>'
        +'<table class="acx-tbl"><tbody><tr class="sub"><td>الإجماليات على مراكز التكلفة</td><td class="m" style="width:20%">'+N(r.ccTotal)+'</td></tr>'
        +(Z(r.none.dr)&&Z(r.none.cr)?'':'<tr class="nocc"><td>بدون مركز تكلفة</td><td class="m">'+N(r.none.v)+'</td></tr>')
        +out
        +'<tr class="acct"><td>الإجمالي على مستوى الحساب</td><td class="m">'+N(r.all.v)+'</td></tr></tbody></table></div></div>';
    }).join("");
  }
  function chipsOf(d){
    var f=d.f, c=[["الفترة",glMiniRange(f)],["طريقة العرض",viewLbl(f.view)],["نوع الحسابات",TYPES[f.type]||TYPES.any]];
    c.push(["الحسابات",(f.accFrom||"أول حساب")+" ← "+(f.accTo||"آخر حساب")]);
    c.push(["مراكز التكلفة",(f.cFrom||"أول مركز")+" ← "+(f.cTo||"آخر مركز")]);
    c.push(["عدد الحسابات",String(d.list.length)]);
    return c;
  }
  function grandHtml(d){
    if(!d.oneType||!d.list.length) return "";
    return '<h4 class="acx-gh">إجمالي التقرير</h4><table class="acx-grand"><tbody><tr><td>إجمالي التقرير على مراكز التكلفة</td><td class="m">'+N(d.tot.cc)+'</td></tr><tr><td>إجمالي التقرير على مستوى الحسابات</td><td class="m">'+N(d.list.reduce(function(s,r){return s+r.all.v;},0))+'</td></tr></tbody></table>';
  }
  M.body=function(d,print){
    var f=d.f;
    var chips=chipsOf(d).map(function(x){return x[0]+": <b>"+esc(x[1])+"</b>";});
    var head=glMiniHead(M.title,f,chips);
    if(!d.list.length) return CSS+head+'<div class="gltb-empty">لا توجد حركات في هذه الفلاتر</div>';
    return CSS+head+(f.view==="det"?detBody(d):sumBody(d))+grandHtml(d);
  };

  var PCSS='@page{size:A4 portrait;margin:12mm 9mm 12mm}*{box-sizing:border-box}'
    +'body{margin:0;font-family:Cairo,CairoEmb,Tahoma,Arial,sans-serif;font-size:10.5px;color:#111;-webkit-print-color-adjust:exact;print-color-adjust:exact}'
    +'.acx-ttl{margin:0 0 6px;padding:8px 12px;background:#0f2a52;color:#fff;border-radius:6px;font-size:15px;font-weight:900;text-align:center}'
    +'.acx-info{display:grid;grid-template-columns:repeat(3,1fr);gap:4px 10px;margin:0 0 10px;padding:7px 10px;border:1px solid #cbd5e1;border-radius:6px;background:#f8fafc;font-size:10px;color:#334155}'
    +'.acx-info b{color:#0f2a52}'
    +'.acx-acc{border:1px solid #94a3b8!important;border-radius:6px!important;margin:0 0 10px!important}'
    +'.acx-acc th{background:#1f3864!important;color:#fff!important;border:1px solid #1f3864!important;font-size:10px!important;padding:5px 6px!important}'
    +'.acx-acc td{border:1px solid #cbd5e1!important;padding:3px 6px!important}'
    +'.acx-cc{margin:6px 8px 8px!important}.acx-tbl{margin:0 8px 8px!important;width:calc(100% - 16px)!important}'
    +'thead{display:table-header-group}tfoot{display:table-row-group}tr{break-inside:avoid;page-break-inside:avoid}'
    +'.keep{break-inside:avoid;page-break-inside:avoid}'
    +'h3,h4{break-after:avoid;page-break-after:avoid}'
    +'.glra-rpt-foot{margin-top:10px}';
  var _oldPH=window.glMiniPrintHtml;
  function attr(v){ return String(v==null?"":v).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;"); }
  window.igAcxPrintHtml=function(d){
    var f=d.f, title=M.title+" — "+viewLbl(f.view);
    var ch=chipsOf(d), info=ch.map(function(x){return x[0]+": "+x[1];}).join(" · ");
    var co=(typeof glCurrentCompanyName==="function")?glCurrentCompanyName():"";
    var brand=(typeof glRptBrandHeader==="function")?glRptBrandHeader(title):"";
    var body=d.list.length?(f.view==="det"?detBody(d):sumBody(d))+grandHtml(d):'<div style="text-align:center;padding:20px;color:#64748b">لا توجد حركات في هذه الفلاتر</div>';
    return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>'+esc(title)+'</title><style>'+(typeof GL_PRO_PRINT!=="undefined"?GL_PRO_PRINT:"")+PCSS+'</style></head>'
      +'<body data-pdf-portrait="1" data-report-title="'+attr(title)+'" data-report-info="'+attr(info)+'">'
      +brand+'<div class="acx-ttl">'+esc(title)+'</div>'
      +'<div class="acx-info">'+ch.map(function(x){return '<div>'+esc(x[0])+': <b>'+esc(x[1])+'</b></div>';}).join("")+'</div>'
      +CSS+body+(typeof glTbBrandFooter==="function"?glTbBrandFooter():"")
      +'</body></html>';
  };
  if(typeof _oldPH==="function"){
    window.glMiniPrintHtml=function(k,d){ return k==="acx"?window.igAcxPrintHtml(d):_oldPH.apply(this,arguments); };
  }

  window.igAcxExcel=function(){
    if(typeof XLSX==="undefined") return toast("مكتبة Excel غير محمّلة","err");
    glMiniSave("acx"); var f=glMiniState("acx"), d=M.build(f); if(!d) return;
    if(!d.list.length) return toast("لا توجد حركات في هذه الفلاتر","err");
    var aoa=[["__IG_COMPANY_BRAND__"],[M.title+" — "+viewLbl(f.view)],["من تاريخ",f.from,"إلى تاريخ",f.to]];
    if(f.accFrom||f.accTo) aoa.push(["من حساب",f.accFrom||"","إلى حساب",f.accTo||""]);
    if(f.cFrom||f.cTo) aoa.push(["من مركز",f.cFrom||"","إلى مركز",f.cTo||""]);
    aoa.push([]);
    var r2=function(v){return Math.round((Number(v)||0)*100)/100;};
    d.list.forEach(function(r){
      aoa.push(["رقم الحساب",r.a.account_code,"اسم الحساب",r.a.account_name]);
      if(f.view==="det"){
        groups(r).forEach(function(g){
          aoa.push(["مركز التكلفة",g.c?g.c.center_code:"",g.c?ccName(g.c):"بدون مركز تكلفة"]);
          aoa.push(["التاريخ","رقم القيد","الشرح","القيمة"]);
          g.lines.forEach(function(x){ aoa.push([x.date,x.no||"",x.desc,r2(x.v)]); });
          aoa.push(["إجمالي مركز التكلفة","","",r2(g.v)]);
          aoa.push([]);
        });
        aoa.push(["الإجماليات على مراكز التكلفة","","",r2(r.ccTotal)]);
        if(!(Z(r.none.dr)&&Z(r.none.cr))) aoa.push(["بدون مركز تكلفة","","",r2(r.none.v)]);
        if(d.cFilter&&!(Z(r.out.dr)&&Z(r.out.cr))) aoa.push(["خارج مدى المراكز أو بدون مركز","","",r2(r.out.v)]);
        aoa.push(["الإجمالي على مستوى الحساب","","",r2(r.all.v)]);
      }else{
        aoa.push(["رقم مركز التكلفة","اسم مركز التكلفة","القيمة"]);
        r.ccList.forEach(function(x){ aoa.push([x.c.center_code,ccName(x.c),r2(x.v)]); });
        aoa.push(["الإجماليات على مراكز التكلفة","",r2(r.ccTotal)]);
        if(!(Z(r.none.dr)&&Z(r.none.cr))) aoa.push(["بدون مركز تكلفة","",r2(r.none.v)]);
        if(d.cFilter&&!(Z(r.out.dr)&&Z(r.out.cr))) aoa.push(["خارج مدى المراكز أو بدون مركز","",r2(r.out.v)]);
        aoa.push(["الإجمالي على مستوى الحساب","",r2(r.all.v)]);
      }
      aoa.push([]);
    });
    var ws=XLSX.utils.aoa_to_sheet(aoa);
    ws["!cols"]=f.view==="det"?[{wch:28},{wch:14},{wch:44},{wch:16}]:[{wch:30},{wch:36},{wch:16},{wch:30}];
    var wb=XLSX.utils.book_new(); wb.Workbook={Views:[{RTL:true}]}; XLSX.utils.book_append_sheet(wb,ws,"تحليل الحسابات");
    XLSX.writeFile((typeof igXlsxPolish==="function")?igXlsxPolish(wb):wb,"تحليل_الحسابات_على_مراكز_التكلفة_"+(f.view==="det"?"تفصيلي":"إجمالي")+".xlsx");
  };

  window.glRenderRptAcx=function(){
    var h=glRenderMini("acx"), anchor='<button type="button" onclick="glRptShare(\'acx\')"';
    var i=h.indexOf(anchor);
    if(i<0) return h;
    return h.slice(0,i)+'<button type="button" onclick="igAcxExcel()" title="Excel">📊 Excel</button>'+h.slice(i);
  };
})();
