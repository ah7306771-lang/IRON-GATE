/* 327: مقارنة دفترية — ميزان البرنامج قصاد ميزان مراجعة خارجي (Excel أو PDF). الشاشة قراءة بس ومش بتكتب أي حاجة في قاعدة البيانات */
(function(){"use strict";
function q2(v){return Math.round((Number(v)||0)*100)/100}
function M(v){return(Number(v)||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}
function E(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function DMY(v){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(v||""));return m?m[3]+"/"+m[2]+"/"+m[1]:String(v||"")}
function today(){var d=new Date;return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function co(){try{return String(typeof CUR_CO!=="undefined"?CUR_CO:"")}catch(e){return""}}
function T(msg,k){try{toast(msg,k||"ok")}catch(e){}}
function rr(){try{if(typeof glRender==="function")glRender()}catch(e){console.warn(e)}}
/* ===== تطبيع النصوص والأرقام ===== */
var AD={"٠":"0","١":"1","٢":"2","٣":"3","٤":"4","٥":"5","٦":"6","٧":"7","٨":"8","٩":"9","۰":"0","۱":"1","۲":"2","۳":"3","۴":"4","۵":"5","۶":"6","۷":"7","۸":"8","۹":"9"};
function dig(s){return String(s==null?"":s).replace(/[٠-٩۰-۹]/g,function(c){return AD[c]}).replace(/٫/g,".").replace(/٬/g,",")}
function clean(s){return dig(s).normalize("NFKC").replace(/\u0640/g,"").replace(/[\u200e\u200f\u202a-\u202e\u00a0]/g," ").replace(/\s+/g," ").trim()}
function nkey(s){return clean(s).replace(/[\u064B-\u0652\u0670]/g,"").replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").replace(/[^0-9A-Za-z\u0600-\u06FF]+/g,"").toLowerCase()}
function ckey(s){var t=clean(s);if(/^\d+\.0+$/.test(t))t=t.replace(/\.0+$/,"");return t.replace(/[^0-9A-Za-z]/g,"").toUpperCase()}
var NUMRE=/^[\s(+\-]*\d[\d,\s]*(\.\d+)?[\s)\-]*(مدين|دائن|م|د|dr|cr|db)?\.?$/i;
function isNum(v){if(typeof v==="number")return isFinite(v);var s=clean(v);if(!s)return false;return NUMRE.test(s)}
function num(v){if(typeof v==="number")return isFinite(v)?v:0;var s=clean(v);if(!s||s==="-"||s==="—")return 0;var neg=false;
  if(/\(.*\)/.test(s))neg=true;if(/^-/.test(s)||/-$/.test(s.replace(/\s*(مدين|دائن|dr|cr)\.?$/i,"")))neg=true;
  if(/(دائن|\bcr\b)\.?$/i.test(s))neg=true;
  var d=s.replace(/[^\d.]/g,"");if(!d)return 0;var x=parseFloat(d);if(!isFinite(x))return 0;return neg?-x:x}
function looksCode(v){var s=clean(v);if(!s)return false;if(/[,]/.test(s))return false;if(s.split(" ").some(function(x){return /^-?\d*\.\d+$/.test(x)&&!/^\d{3,}\.0+$/.test(x)}))return false;if(/^0+$/.test(s))return false;return /^[A-Za-z]{0,3}[\d][\d\-./ ]{1,}$/.test(s)&&s.replace(/\D/g,"").length>=2}
function isJunkRow(t,c){var s=clean(t);if(/(الصفح[ةه]|صفح[ةه]\s*(رقم|:|\d)|^page\b|\bpage\s*\d|من\s*حساب|[إا]لى\s*حساب|حتى\s*حساب|تاريخ\s*الطباع|طبع\s*(بواسط|في)|المستخدم\s*:|من\s*تاريخ|[إا]لى\s*تاريخ|حتى\s*تاريخ)/i.test(s))return true;var big=(clean(c)+" "+s).match(/\d{6,}/g);return !!(big&&big.length>1)}
function isTotalRow(t){return /(اجمال|إجمال|الإجمالي|الاجمالي|مجموع|المجموع|total|grand)/i.test(t)}
/* ===== الحالة ===== */
var LS="igBookCmp:";
var S=window.__igBookCmp=window.__igBookCmp||{to:"",show:"diff",tol:"0.01",level:"auto",q:"",file:null,busy:false,err:"",showMap:false};
function saveLS(){try{if(!S.file){localStorage.removeItem(LS+co());return}var f=S.file;var o={name:f.name,kind:f.kind,sheets:f.sheets,sheet:f.sheet,grid:f.grid.length>6000?f.grid.slice(0,6000):f.grid,map:f.map,auto:f.auto,fileDate:f.fileDate,at:f.at,co:co()};localStorage.setItem(LS+co(),JSON.stringify(o))}catch(e){}}
function loadLS(){if(S.file&&S.file.co===co())return;S.file=null;try{var o=JSON.parse(localStorage.getItem(LS+co())||"null");if(o&&o.grid){o.co=co();o.wb=null;S.file=o}}catch(e){}}
/* ===== قراءة الرؤوس من الشبكة (صفوف وأعمدة) ===== */
var KW={code:/(رقم\s*الحساب|كود|الكود|رمز|رقم|code|acc(ount)?\s*(no|num|#)|^no\.?$)/i,
  name:/(اسم\s*الحساب|اسم|البيان|الحساب|بيان|name|description|account)/i,
  dr:/(مدين|debit|\bdr\b)/i,cr:/(دائن|credit|\bcr\b)/i,
  close:/(ختام|آخر|اخر|نهاي|اقفال|إقفال|closing|ending|end\b|final)/i,open:/(أول|اول|افتتاح|بداي|opening|begin)/i,move:/(حرك|خلال|movement|period|activity)/i,
  bal:/(رصيد|الرصيد|balance|صافي|net)/i,nat:/(طبيعة|نوع\s*الرصيد|nature|dr\s*\/\s*cr|مدين\s*\/\s*دائن)/i};
function cellT(v){return v==null?"":(typeof v==="number"?String(v):clean(v))}
function headerScore(row){var sc=0,hasNum=0;(row||[]).forEach(function(c){var t=cellT(c);if(!t)return;if(isNum(c)&&!/[a-z\u0600-\u06FF]/i.test(t)){hasNum++;return}if(KW.dr.test(t)||KW.cr.test(t))sc+=2;if(KW.code.test(t))sc+=2;if(KW.name.test(t))sc+=1;if(KW.bal.test(t))sc+=1});return sc-hasNum*2}
function detect(grid){
  var best=-1,bi=-1;for(var i=0;i<Math.min(grid.length,40);i++){var s=headerScore(grid[i]);if(s>best){best=s;bi=i}}
  var ncol=0;grid.forEach(function(r){if(r&&r.length>ncol)ncol=r.length});
  if(best<3)bi=-1;
  /* صف رأس فوقه (مجموعات مدموجة زي «رصيد آخر المدة»): بيتملا لليمين على الخانات الفاضية */
  var labels=[],group=[],sub=[];
  for(var c=0;c<ncol;c++){sub[c]=bi>=0?cellT(grid[bi][c]):"";group[c]=""}
  if(bi>0){var up=grid[bi-1]||[];var textCells=up.filter(function(x){return cellT(x)&&!isNum(x)}).length;if(textCells>=1&&up.filter(function(x){return isNum(x)&&!/[\u0600-\u06FF]/.test(cellT(x))}).length===0){var last="";for(c=0;c<ncol;c++){var t=cellT(up[c]);if(t)last=t;else if(!sub[c])last="";group[c]=t||last}}}
  /* صف رأس تحته (لو الرأس سطرين وتاني سطر فيه مدين/دائن) */
  var dataStart=bi+1;
  if(bi>=0&&grid[bi+1]){var nx=grid[bi+1];var drcr=nx.filter(function(x){var t=cellT(x);return KW.dr.test(t)||KW.cr.test(t)}).length;if(drcr>=2){for(c=0;c<ncol;c++){var g=sub[c]||group[c];group[c]=g;sub[c]=cellT(nx[c])}var last2="";for(c=0;c<ncol;c++){if(group[c])last2=group[c];else if(!sub[c]||KW.dr.test(sub[c])||KW.cr.test(sub[c]))group[c]=last2}dataStart=bi+2}}
  for(c=0;c<ncol;c++)labels[c]=[group[c]&&group[c]!==sub[c]&&!(sub[c]&&(KW.code.test(sub[c])||KW.name.test(sub[c]))&&!/(رصيد|حرك|مد[ةه]|فتر|مدين|دائن|balance|debit|credit|period|open|clos)/i.test(group[c]))?group[c]:"",sub[c]||""].filter(Boolean).join(" · ");
  var data=grid.slice(Math.max(0,dataStart));
  /* الأعمدة */
  var colStat=[];for(c=0;c<ncol;c++){var n=0,codes=0,txt=0,nz=0,emb=0,seen={},uq=0;data.slice(0,400).forEach(function(r){var v=r&&r[c];var t=cellT(v);if(!t)return;n++;var cv=codeOf(v);if(cv){codes++;var k=ckey(cv);if(!seen[k]){seen[k]=1;uq++}}else if(isNum(v)){if(num(v))nz++}else{txt++;if(splitCode(t))emb++}});colStat[c]={n:n,codes:codes,uq:uq,txt:txt,nz:nz,emb:emb,lab:labels[c]}}
  var map={code:-1,name:-1,dr:-1,cr:-1,net:-1,nat:-1,flip:false,mode:"drcr"};
  var cand=function(f){var o=[];for(var c=0;c<ncol;c++)if(f(c))o.push(c);return o};
  var codeC=cand(function(c){return KW.code.test(labels[c])&&!KW.dr.test(labels[c])&&!KW.cr.test(labels[c])&&!KW.bal.test(labels[c])&&colStat[c].n>0&&colStat[c].codes>=colStat[c].n*0.5&&colStat[c].uq>=colStat[c].codes*0.7});
  if(!codeC.length)codeC=cand(function(c){return colStat[c].n>0&&colStat[c].codes>=colStat[c].n*0.6&&colStat[c].uq>=colStat[c].codes*0.7&&colStat[c].codes>=3});
  if(codeC.length){codeC.sort(function(a,b){return colStat[b].codes-colStat[a].codes});map.code=codeC[0]}
  var nameC=cand(function(c){return c!==map.code&&KW.name.test(labels[c])&&!KW.dr.test(labels[c])&&!KW.cr.test(labels[c])&&!KW.bal.test(labels[c])&&colStat[c].txt>0});
  if(!nameC.length)nameC=cand(function(c){return c!==map.code&&colStat[c].txt>=colStat[c].n*0.5&&colStat[c].txt>0});
  if(nameC.length){nameC.sort(function(a,b){return colStat[b].txt-colStat[a].txt});map.name=nameC[0]}
  var drs=cand(function(c){return KW.dr.test(labels[c])&&!KW.cr.test(labels[c])&&c!==map.code&&c!==map.name}),crs=cand(function(c){return KW.cr.test(labels[c])&&!KW.dr.test(labels[c])&&c!==map.code&&c!==map.name});
  var natC=cand(function(c){if(c===map.code||c===map.name)return false;var hit=0,n=0;data.slice(0,300).forEach(function(r){var t=cellT(r&&r[c]);if(!t)return;n++;if(/^(مدين|دائن|dr|cr|م|د)\.?$/i.test(t))hit++});return n>0&&hit>=n*0.6});
  if(natC.length)map.nat=natC[0];
  var pick=function(list){if(!list.length)return-1;var cl=list.filter(function(c){return KW.close.test(labels[c])});if(cl.length)return cl[cl.length-1];var nonOM=list.filter(function(c){return!KW.open.test(labels[c])&&!KW.move.test(labels[c])});if(nonOM.length&&nonOM.length<list.length)return nonOM[nonOM.length-1];return list[list.length-1]};
  if(drs.length&&crs.length){map.dr=pick(drs);map.cr=pick(crs);map.mode="drcr"}
  else{var bal=cand(function(c){return c!==map.code&&c!==map.name&&c!==map.nat&&colStat[c].nz>0&&colStat[c].codes<colStat[c].n*0.5});var bl=cand(function(c){return c!==map.code&&c!==map.name&&c!==map.nat&&colStat[c].nz>0&&KW.bal.test(labels[c])&&!KW.nat.test(labels[c])});var pool=bl.length?bl:bal;var cl=pool.filter(function(c){return KW.close.test(labels[c])});map.net=cl.length?cl[cl.length-1]:(pool.length?pool[pool.length-1]:-1);map.mode="net"}
  /* تاريخ الميزان من أول صفوف الملف (لو مكتوب) */
  var fileDate="";var dre=/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/g;var isore=/(\d{4})-(\d{2})-(\d{2})/g;
  for(var r=0;r<Math.min(bi>=0?bi:6,8);r++)(grid[r]||[]).forEach(function(v){var t=cellT(v),m;dre.lastIndex=0;while((m=dre.exec(t))){var d=m[3]+"-"+String(m[2]).padStart(2,"0")+"-"+String(m[1]).padStart(2,"0");if(+m[2]<=12&&+m[1]<=31&&d>fileDate)fileDate=d}isore.lastIndex=0;while((m=isore.exec(t))){var d2=m[0];if(d2>fileDate)fileDate=d2}});
  return{hdr:bi,dataStart:dataStart,ncol:ncol,labels:labels,map:map,fileDate:fileDate}}
function splitCode(t){var s=clean(t);var m=s.match(/^([A-Za-z]{0,3}\d[\d\-.\/]{2,})\s*[-–:|]?\s+(\S.*)$/);if(m&&looksCode(m[1]))return{code:m[1],name:m[2]};m=s.match(/^(.*\S)\s+[-–:|]?\s*([A-Za-z]{0,3}\d[\d\-.\/]{2,})$/);if(m&&looksCode(m[2])&&/[\u0600-\u06FFA-Za-z]/.test(m[1]))return{code:m[2],name:m[1]};return null}
function codeOf(v){var s=clean(v);if(!s)return"";if(looksCode(s))return s;if(/[\u0600-\u06FFA-Za-z]{2}/.test(s))return"";return findCodeTok(s)}
function findCodeTok(t){var ts=clean(t).split(" ");for(var i=0;i<ts.length;i++){var x=ts[i];if(/^[A-Za-z]{0,3}\d[\d\-\/]{2,}$/.test(x)&&looksCode(x))return x}return""}
function rowsFrom(f){var g=f.grid,a=f.auto,m=f.map,out=[];if(!g)return out;
  for(var i=Math.max(0,a.dataStart);i<g.length;i++){var r=g[i]||[];
    var code=m.code>=0?cellT(r[m.code]):"",name=m.name>=0?cellT(r[m.name]):"";
    if(code&&!looksCode(r[m.code])){var tk=findCodeTok(code);if(tk)code=tk;else{if(!name&&!isNum(r[m.code]))name=code;code=""}}
    if(!code&&name){if(looksCode(name)&&!/[\u0600-\u06FF]/.test(name)){code=name;name=""}else{var sp=splitCode(name);if(sp){code=sp.code;name=sp.name}}}
    if(!code&&!name)continue;
    if(isJunkRow(name,code))continue;
    var lab=(code+" "+name);if(!code&&isTotalRow(lab))continue;
    if(KW.dr.test(lab)&&KW.cr.test(lab)&&!code)continue;
    var dr=0,cr=0,net=0,has=false;
    if(m.mode==="drcr"){var dv=m.dr>=0?r[m.dr]:"",cv=m.cr>=0?r[m.cr]:"";if(cellT(dv)&&!isNum(dv)&&cellT(cv)&&!isNum(cv))continue;dr=Math.abs(num(dv));cr=Math.abs(num(cv));has=isNum(dv)||isNum(cv);if(num(dv)<0&&!cellT(cv)){cr=dr;dr=0}net=dr-cr}
    else{var v=m.net>=0?r[m.net]:"";has=isNum(v);net=num(v);if(m.nat>=0){var nt=cellT(r[m.nat]);if(/^(دائن|cr|د)\.?$/i.test(nt))net=-Math.abs(net);else if(/^(مدين|dr|م)\.?$/i.test(nt))net=Math.abs(net)}if(m.flip)net=-net;dr=net>0?net:0;cr=net<0?-net:0}
    if(!has&&!code)continue;
    out.push({i:i,code:code,name:name,dr:q2(dr),cr:q2(cr),net:q2(net)})}
  /* لو الملف فيه أرقام حسابات: نقارن الصفوف اللي ليها رقم حساب بس (أرقام الصفحات والعناوين بتتشال) */
  var withCode=out.filter(function(x){return x.code}).length;if(withCode>=3&&withCode>=out.length*0.6)out=out.filter(function(x){return x.code});
  return out}
/* ===== PDF → شبكة صفوف وأعمدة ===== */
function revAr(s){if(!/[\u0600-\u06FF]/.test(s))return s;return s.split("").reverse().join("").replace(/[0-9A-Za-z.,\/:\-()]+/g,function(m){return m.split("").reverse().join("")})}
async function pdfGrid(buf){
  var lib=await _glLoadPdfJs();var doc=await lib.getDocument({data:buf}).promise;var lines=[];
  for(var p=1;p<=doc.numPages;p++){var pg=await doc.getPage(p);var vp=pg.getViewport({scale:1});var tc=await pg.getTextContent();
    var its=tc.items.filter(function(it){return it.str&&it.str.trim()&&((it.width||0)>0.5||/[0-9A-Za-z\u0600-\u06FF]/.test(it.str))}).map(function(it){var x=it.transform[4],y=vp.height-it.transform[5];return{x0:x,x1:x+(it.width||0),xc:x+(it.width||0)/2,y:y,h:Math.abs(it.transform[3])||8,t:it.str}});
    its.sort(function(a,b){return a.y-b.y||a.x0-b.x0});var cur=null;
    its.forEach(function(it){if(cur&&Math.abs(it.y-cur.y)<=Math.max(2.5,Math.min(it.h,cur.items[0].h)*0.45)){cur.items.push(it)}else{cur={y:it.y,page:p,items:[it]};lines.push(cur)}});}
  /* اتجاه النص العربي: نجرب الشكل الأصلي والمعكوس ونختار اللي كلماته المعروفة أكتر */
  var known=/(مدين|دائن|الحساب|رصيد|اسم|رقم|اجمالي|إجمالي|المدة|البيان|حساب)/g,a=0,b=0;lines.slice(0,200).forEach(function(l){l.items.forEach(function(it){a+=(it.t.match(known)||[]).length;b+=(revAr(it.t).match(known)||[]).length})});
  var flip=b>a;lines.forEach(function(l){l.items.forEach(function(it){if(flip)it.t=revAr(it.t);it.t=clean(it.t).replace(/ا([إأآ])ل/g,"ال$1")})});
  /* سطر الرؤوس */
  var hs=function(l){var sc=0;l.items.forEach(function(it){if(KW.dr.test(it.t)||KW.cr.test(it.t))sc+=2;if(KW.code.test(it.t))sc+=1;if(KW.name.test(it.t))sc+=1});return sc};
  var hi=-1,hb=0;lines.forEach(function(l,i){var s=hs(l);if(s>hb){hb=s;hi=i}});
  if(hi<0||hb<3)throw new Error("مش لاقي سطر الرؤوس (مدين / دائن) في الملف");
  var rtl=lines.slice(hi,hi+40).some(function(l){return l.items.some(function(it){return /[\u0600-\u06FF]/.test(it.t)})});
  var anchors=lines[hi].items.slice();
  /* لو سطر الرؤوس فيه مدين/دائن بس، رقم الحساب واسمه بيبقوا في السطر اللي فوقه */
  var up=hi>0?lines[hi-1]:null;var upUsed=false;
  if(up&&up.page===lines[hi].page&&Math.abs(lines[hi].y-up.y)<40){up.items.forEach(function(it){var over=lines[hi].items.some(function(a){return a.xc>=it.x0-6&&a.xc<=it.x1+6});if(!over&&(KW.code.test(it.t)||KW.name.test(it.t)||KW.bal.test(it.t)||KW.nat.test(it.t))){anchors.push(it);upUsed=true}})}
  anchors.sort(function(x,y){return x.x0-y.x0});
  var merged=[];anchors.forEach(function(it){var l=merged[merged.length-1];if(l&&it.x0-l.x1<4&&!(KW.dr.test(it.t)||KW.cr.test(it.t)||KW.dr.test(l.t)||KW.cr.test(l.t))){l.x1=it.x1;l.t=rtl?it.t+" "+l.t:l.t+" "+it.t;l.xc=(l.x0+l.x1)/2}else merged.push({x0:it.x0,x1:it.x1,xc:it.xc,t:it.t})});
  if(rtl)merged.reverse();var NC=merged.length;
  var isAmtCol=merged.map(function(a){return KW.dr.test(a.t)||KW.cr.test(a.t)||KW.bal.test(a.t)});
  var codeIdx=-1,nameIdx=-1;merged.forEach(function(a,i){if(isAmtCol[i])return;if(codeIdx<0&&KW.code.test(a.t)&&!/اسم/.test(a.t))codeIdx=i;else if(nameIdx<0&&KW.name.test(a.t))nameIdx=i});
  var nearest=function(xc){var bi=0,bd=1e9;merged.forEach(function(a,i){var d=Math.abs(a.xc-xc);if(d<bd){bd=d;bi=i}});return bi};
  /* صف المجموعات فوق الرؤوس (زي «رصيد آخر المدة») */
  var grp=new Array(NC).fill("");for(var k=hi-1;k>=Math.max(0,hi-2);k--){if(lines[k].page!==lines[hi].page)break;lines[k].items.forEach(function(it){if(anchors.indexOf(it)>=0||!/[\u0600-\u06FFa-z]/i.test(it.t))return;merged.forEach(function(a,i){if(a.xc>=it.x0-6&&a.xc<=it.x1+6&&!grp[i])grp[i]=it.t})})}
  var hdrSig=lines[hi].items.map(function(it){return it.t}).join("|");var upSig=upUsed?up.items.map(function(it){return it.t}).join("|"):"\u0000";
  var grid=[];for(var pk=Math.max(0,hi-9);pk<hi-1;pk++){if(lines[pk].page===lines[hi].page)grid.push([lines[pk].items.map(function(it){return it.t}).join(" ")])}grid.push(grp.slice(),merged.map(function(a){return a.t}));
  lines.forEach(function(l,i){if(i<=hi)return;var sig=l.items.map(function(it){return it.t}).join("|");if(sig===hdrSig||sig===upSig||hs(l)>=hb)return;
    var row=new Array(NC).fill("");var parts=new Array(NC).fill(null).map(function(){return[]});
    l.items.forEach(function(it){var t=it.t;if(!t)return;var c=nearest(it.xc);
      /* رقم حساب طويل وقع تحت عمود مبالغ (لأن الاسم محاذي يمين والكود في آخر الخانة): يرجع لعمود الكود أو الاسم */
      if(/^[A-Za-z]{0,3}\d{6,}$/.test(t.replace(/\s+/g,""))&&isAmtCol[c]){c=codeIdx>=0?codeIdx:(nameIdx>=0?nameIdx:c)}
      else if(isAmtCol[c]&&nameIdx>=0&&/[\u0600-\u06FF]{2}/.test(t)&&!/\d/.test(t)){c=nameIdx}
      parts[c].push(it)});
    parts.forEach(function(ps,c){ps.sort(function(x,y){return rtl?y.x0-x.x0:x.x0-y.x0});row[c]=ps.reduce(function(acc,x,j){if(!j)return x.t;var pv=ps[j-1],gap=rtl?pv.x0-x.x1:x.x0-pv.x1;return acc+(gap>1.2?" ":"")+x.t},"").trim()});
    if(row.some(function(x){return x}))grid.push(row)});
  return grid}
/* ===== قراءة الملف ===== */
function ensureX(){return new Promise(function(res,rej){if(window.XLSX)return res(window.XLSX);var done=false;var h=function(){if(window.XLSX&&!done){done=true;res(window.XLSX)}};window.addEventListener("ig-lib-ready",h);var tm=setInterval(h,300);setTimeout(function(){clearInterval(tm);if(!done){if(window.XLSX){done=true;return res(window.XLSX)}var sc=document.createElement("script");sc.src="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";sc.onload=function(){done=true;res(window.XLSX)};sc.onerror=function(){rej(new Error("تعذر تحميل مكتبة Excel — اتأكد من الإنترنت"))};document.head.appendChild(sc)}},6000)})}
function sheetGrid(X,ws){return X.utils.sheet_to_json(ws,{header:1,defval:"",raw:true,blankrows:false})}
function setFile(name,kind,grid,sheets,sheet,wb){var a=detect(grid);var f={name:name,kind:kind,grid:grid,sheets:sheets||[],sheet:sheet||"",wb:wb||null,auto:a,map:Object.assign({},a.map),fileDate:a.fileDate,at:Date.now(),co:co()};S.file=f;S.showMap=false;if(a.fileDate)S.to=a.fileDate;var n=rowsFrom(f).length;saveLS();if(!n){S.showMap=true;T("قريت الملف بس مش لاقي حسابات بأرقام — ظبط الأعمدة من «ظبط الأعمدة»","err")}else T("اتقرا "+n+" حساب من «"+name+"»"+(a.fileDate?" — تاريخ الميزان "+DMY(a.fileDate):""))}
window.igBcPick=function(inp){var file=inp&&inp.files&&inp.files[0];if(!file)return;var X=null;try{X=window.XLSX}catch(e){}
  var nm=file.name||"ملف";var isPdf=/\.pdf$/i.test(nm)||file.type==="application/pdf";
  if(file.size>15*1024*1024){T("الملف أكبر من 15 ميجا","err");inp.value="";return}
  S.busy=true;S.err="";rr();
  var rd=new FileReader();rd.onload=async function(){try{var buf=rd.result;
      if(isPdf){var g=await pdfGrid(new Uint8Array(buf));setFile(nm,"pdf",g)}
      else{X=X||await ensureX();var wb;if(/\.csv$/i.test(nm)){var txt=new TextDecoder("utf-8").decode(new Uint8Array(buf));wb=X.read(txt,{type:"string"})}else wb=X.read(new Uint8Array(buf),{type:"array",cellDates:true});
        var best=null,bs=-1;wb.SheetNames.forEach(function(sn){var g=sheetGrid(X,wb.Sheets[sn]);var d=detect(g);var f={grid:g,auto:d,map:d.map};var sc=rowsFrom(f).length;if(sc>bs){bs=sc;best=sn}});
        setFile(nm,"xlsx",sheetGrid(X,wb.Sheets[best]),wb.SheetNames.slice(),best,wb)}
    }catch(e){console.warn(e);S.err=String(e&&e.message||e);T("❌ تعذر قراءة الملف: "+S.err,"err")}finally{S.busy=false;inp.value="";rr()}};
  rd.onerror=function(){S.busy=false;S.err="تعذر قراءة الملف";rr()};rd.readAsArrayBuffer(file)};
window.igBcSheet=async function(sn){var f=S.file;if(!f||!f.wb){T("ارفع الملف تاني عشان تغيّر الشيت","err");return}var X=window.XLSX||await ensureX();var g=sheetGrid(X,f.wb.Sheets[sn]);setFile(f.name,f.kind,g,f.sheets,sn,f.wb);rr()};
window.igBcClear=function(){S.file=null;S.err="";saveLS();rr()};
window.igBcMap=function(k,v){if(!S.file)return;var m=S.file.map;if(k==="flip")m.flip=!!v;else if(k==="mode")m.mode=v;else m[k]=+v;saveLS();rr()};
window.igBcMapReset=function(){if(!S.file)return;S.file.map=Object.assign({},S.file.auto.map);saveLS();rr()};
window.igBcToggleMap=function(){S.showMap=!S.showMap;rr()};
window.igBcSet=function(k,v){S[k]=v;rr()};
window.igBcSearch=function(v){S.q=v;var el=document.getElementById("igBcTable");if(el){var d=compute();if(d)el.innerHTML=tableHtml(d,true)}};
/* ===== المقارنة ===== */
function appTb(to){var acc=glState.accounts||[];if(!acc.length)return null;var maxL=1;acc.forEach(function(a){var L=Number(a.level_no)||1;if(L>maxL)maxL=L});
  var fy=(glState.years||[]).find(function(y){return String(y.start_date).slice(0,10)<=to&&String(y.end_date).slice(0,10)>=to});var from=fy?String(fy.start_date).slice(0,10):to.slice(0,4)+"-01-01";if(from>to)from=to;
  var r=glTbCompute({from:from,to:to,level:maxL,only:false,accFrom:"",accTo:"",noZero:false,cmp:false});if(!r)return null;
  var cl={};r.rows.forEach(function(x){cl[x.a.id]=q2(x.cl)});return{cl:cl,from:from,maxL:maxL,tot:r.tot}}
function compute(){if(!S.file)return null;var to=S.to||today();var tb=appTb(to);if(!tb)return null;var tol=Math.max(0,Number(S.tol)||0)+0.000001;
  var accs=glState.accounts||[],byId={},kids={},byCode={},byName={};
  accs.forEach(function(a){byId[a.id]=a;if(a.parent_id)(kids[a.parent_id]=kids[a.parent_id]||[]).push(a);var k=ckey(a.account_code);if(k)byCode[k]=a;var n=nkey(a.account_name);if(n)(byName[n]=byName[n]||[]).push(a)});
  var L=function(a){return Number(a.level_no)||1};var leaf=function(a){return!kids[a.id]};
  var anc=function(a){var o=[],c=a&&a.parent_id?byId[a.parent_id]:null,g=0;while(c&&g++<15){o.push(c);c=c.parent_id?byId[c.parent_id]:null}return o};
  var appNet=function(a){return tb.cl[a.id]||0};
  var frows=rowsFrom(S.file);
  /* ربط سطور الملف بحسابات البرنامج */
  var matched={},only=[],dup=0;
  frows.forEach(function(r){var a=null,how="";var k=ckey(r.code);if(k&&byCode[k]){a=byCode[k];how="code"}else{var n=nkey(r.name),c=n&&byName[n];if(c&&c.length===1){a=c[0];how=k?"name2":"name"}}
    if(!a){only.push({file:r});return}r.aid=a.id;
    var m=matched[a.id];if(m){dup++;m.fdr+=r.dr;m.fcr+=r.cr;m.fnet+=r.net;m.n++;if(r.name&&m.fname.indexOf(r.name)<0)m.fname+=" + "+r.name}else matched[a.id]={a:a,how:how,fcode:r.code,fname:r.name,fdr:r.dr,fcr:r.cr,fnet:r.net,n:1}});
  var mIds=Object.keys(matched);
  /* الحسابات اللي ليها أبناء في الملف = مجموعات */
  var grpSet={};mIds.forEach(function(id){anc(matched[id].a).forEach(function(x){if(matched[x.id])grpSet[x.id]=1})});
  var base=mIds.filter(function(id){return!grpSet[id]});
  var lv=S.level==="auto"?0:Number(S.level)||0;
  var levelCnt={};base.forEach(function(id){var l=L(matched[id].a);levelCnt[l]=(levelCnt[l]||0)+1});
  var domL=0,dc=-1;Object.keys(levelCnt).forEach(function(l){if(levelCnt[l]>dc){dc=levelCnt[l];domL=+l}});
  var rows=[];
  var mk=function(o){var an=q2(o.an),fn=q2(o.fn),d=q2(an-fn);o.an=an;o.fn=fn;o.d=d;o.adr=an>0?an:0;o.acr=an<0?-an:0;if(o.fdr==null){o.fdr=fn>0?fn:0;o.fcr=fn<0?-fn:0}return o};
  if(!lv){
    mIds.forEach(function(id){var m=matched[id],a=m.a;rows.push(mk({k:"m",grp:!!grpSet[id],a:a,code:a.account_code,name:a.account_name,fcode:m.fcode,fname:m.fname,how:m.how,n:m.n,an:appNet(a),fn:m.fnet,fdr:q2(m.fdr),fcr:q2(m.fcr),lv:L(a)}))})}
  else{var agg={};base.forEach(function(id){var m=matched[id],a=m.a,t=a;if(L(a)>lv){var an=anc(a).filter(function(x){return L(x)===lv});if(an.length)t=an[0]}var o=agg[t.id]||(agg[t.id]={a:t,fn:0,fdr:0,fcr:0,n:0,how:m.how,fname:"",fcode:""});o.fn+=m.fnet;o.fdr+=m.fdr;o.fcr+=m.fcr;o.n+=m.n;if(t===a){o.fname=m.fname;o.fcode=m.fcode}if(m.how!=="code")o.how=m.how});
    Object.keys(agg).forEach(function(id){var o=agg[id];rows.push(mk({k:"m",grp:false,a:o.a,code:o.a.account_code,name:o.a.account_name,fcode:o.fcode,fname:o.fname,how:o.how,n:o.n,an:appNet(o.a),fn:o.fn,fdr:q2(o.fdr),fcr:q2(o.fcr),lv:L(o.a)}))})}
  only.forEach(function(x){var r=x.file;rows.push(mk({k:"f",grp:false,a:null,code:r.code,name:r.name,fcode:r.code,fname:r.name,an:0,fn:r.net,fdr:r.dr,fcr:r.cr,lv:0}))});
  /* في البرنامج بس: حسابات برصيد ومش متغطية بأي سطر في الملف */
  var cov={};var tgtIds=rows.filter(function(r){return r.a}).map(function(r){return r.a.id});
  (lv?tgtIds:base).forEach(function(id){cov[id]=1;anc(byId[id]).forEach(function(x){cov[x.id]=1})});
  var covered=function(a){if(cov[a.id])return true;return anc(a).some(function(x){return(lv?tgtIds.indexOf(x.id)>=0:(!!matched[x.id]&&!grpSet[x.id]))})};
  var tl=lv||domL||tb.maxL;
  accs.forEach(function(a){var l=L(a);if(!(l===tl||(l<tl&&leaf(a))))return;var v=appNet(a);if(Math.abs(v)<0.005)return;if(covered(a))return;rows.push(mk({k:"a",grp:false,a:a,code:a.account_code,name:a.account_name,an:v,fn:0,fdr:0,fcr:0,lv:l}))});
  rows.forEach(function(r){r.st=r.k==="f"?"file":r.k==="a"?"app":Math.abs(r.d)<tol?"ok":"bad";if(r.grp)r.st2="grp"});
  /* حساب اتنقل في الشجرة: «في الملف بس» و«في البرنامج بس» بنفس الرصيد */
  var appOnly=rows.filter(function(r){return r.st==="app"});rows.forEach(function(r){if(r.st!=="file"||Math.abs(r.fn)<0.005)return;var hit=appOnly.filter(function(x){return!x.pair&&Math.abs(x.an-r.fn)<0.005});if(hit.length===1){r.pair=hit[0].code;hit[0].pair=r.code}});
  rows.sort(function(x,y){return String(x.code||"~"+x.name).localeCompare(String(y.code||"~"+y.name),"en",{numeric:true})});
  var tot={adr:0,acr:0,fdr:0,fcr:0,d:0};rows.forEach(function(r){if(r.grp)return;tot.adr+=r.adr;tot.acr+=r.acr;tot.fdr+=r.fdr;tot.fcr+=r.fcr;tot.d+=r.d});Object.keys(tot).forEach(function(k){tot[k]=q2(tot[k])});
  var cnt={ok:0,bad:0,file:0,app:0,grp:0,name:0};rows.forEach(function(r){if(r.grp){cnt.grp++;if(r.st==="ok"||r.st==="bad")return}cnt[r.st]++;if(r.how==="name"||r.how==="name2")cnt.name++});
  var absD=q2(rows.filter(function(r){return!r.grp&&r.st!=="ok"}).reduce(function(s,r){return s+Math.abs(r.d)},0));
  var fTot={dr:0,cr:0};frows.forEach(function(r){if(r.aid&&grpSet[r.aid])return;fTot.dr+=r.dr;fTot.cr+=r.cr});
  return{rows:rows,tot:tot,cnt:cnt,absD:absD,to:to,from:tb.from,nFile:frows.length,dup:dup,fTot:{dr:q2(fTot.dr),cr:q2(fTot.cr)},domL:domL,tl:tl,lv:lv}}
function shown(d){var q=nkey(S.q||""),qc=ckey(S.q||"");return d.rows.filter(function(r){var s=S.show;var ok=s==="all"?true:s==="grp"?r.grp:r.grp?false:s==="diff"?r.st!=="ok":r.st===s;if(!ok)return false;if(q){var t=nkey((r.code||"")+" "+(r.name||"")+" "+(r.fname||""));if(t.indexOf(q)<0&&!(qc&&ckey(r.code||"").indexOf(qc)>=0))return false}return true})}
var ST={ok:["مطابق","ok"],bad:["فيه فرق","bad"],file:["في الملف بس","warn"],app:["في البرنامج بس","app"]};
function stTag(r){var s=ST[r.st]||ST.ok;return '<span class="bc-st '+s[1]+'">'+s[0]+'</span>'+(r.grp?'<span class="bc-st grp">مجموعة</span>':"")+(r.how==="name"||r.how==="name2"?'<span class="bc-st nm" title="اتربط بالاسم">بالاسم</span>':"")+(r.n>1?'<span class="bc-st nm">'+r.n+' سطور</span>':"")}
function natTxt(v){return Math.abs(v)<0.005?"0.00":M(Math.abs(v))+(v>0?" مدين":" دائن")}
function tableHtml(d,interactive){var list=shown(d);
  var head='<tr><th style="width:3%">#</th><th>رقم الحساب</th><th>اسم الحساب</th><th class="cp">البرنامج مدين</th><th class="cp">البرنامج دائن</th><th class="cf">الملف مدين</th><th class="cf">الملف دائن</th><th>الفرق<small>البرنامج − الملف</small></th><th>الحالة</th></tr>';
  var body=list.map(function(r,i){var nm=E(r.name||"")+((r.fname&&nkey(r.fname)!==nkey(r.name))?'<small>في الملف: '+E(r.fcode&&ckey(r.fcode)!==ckey(r.code)?r.fcode+" · ":"")+E(r.fname)+'</small>':(r.fcode&&r.a&&ckey(r.fcode)!==ckey(r.code)?'<small>كود الملف: '+E(r.fcode)+'</small>':""))+(r.pair?'<small class="bc-pair">↔ نفس الرصيد على '+E(r.pair)+(r.st==="file"?" في البرنامج":" في الملف")+': غالبًا الحساب اتنقل أو اتغير رقمه</small>':"");
    return '<tr class="'+(r.grp?"grp ":"")+(r.st==="ok"?"":"has")+'"><td class="ix">'+(i+1)+'</td><td class="cd">'+E(r.code||"—")+'</td><td class="nm">'+nm+'</td><td class="n cp">'+M(r.adr)+'</td><td class="n cp">'+M(r.acr)+'</td><td class="n cf">'+M(r.fdr)+'</td><td class="n cf">'+M(r.fcr)+'</td><td class="n df'+(Math.abs(r.d)<0.005?" zero":"")+'">'+M(r.d)+'</td><td class="stc">'+stTag(r)+'</td></tr>'}).join("");
  var tot='<tr class="tot"><td></td><td></td><td>الإجمالي ('+d.rows.filter(function(r){return!r.grp}).length+' حساب)</td><td class="n cp">'+M(d.tot.adr)+'</td><td class="n cp">'+M(d.tot.acr)+'</td><td class="n cf">'+M(d.tot.fdr)+'</td><td class="n cf">'+M(d.tot.fcr)+'</td><td class="n">'+M(d.tot.d)+'</td><td></td></tr>';
  return '<table class="prc-t bc-t"><thead>'+head+'</thead><tbody>'+(body||'<tr><td colspan="9" style="padding:24px;color:#8a94a6">'+(S.show==="diff"?"✔ مفيش فروق — كل الحسابات مطابقة":"مفيش حسابات بالشرط ده")+'</td></tr>')+tot+'</tbody></table>'}
function chips(d){var c=["أرصدة البرنامج حتى "+DMY(d.to),"ملف: "+(S.file.name||""),"الفرق = البرنامج − الملف"];if(d.lv)c.push("المقارنة على المستوى "+d.lv);else c.push("المقارنة على مستوى الملف");if(Math.abs(d.fTot.dr-d.fTot.cr)>=0.01)c.push("الملف نفسه مش متزن: مدين "+M(d.fTot.dr)+" / دائن "+M(d.fTot.cr));return c}
function mapHtml(){var f=S.file;if(!f)return"";var a=f.auto,m=f.map,labs=a.labels;
  var opts=function(sel,allowNone){var o=allowNone?'<option value="-1"'+(sel<0?" selected":"")+'>'+(allowNone===2?"— من جوه اسم الحساب —":"— مفيش —")+'</option>':"";for(var c=0;c<a.ncol;c++){var smp="";for(var r=a.dataStart;r<Math.min(f.grid.length,a.dataStart+30);r++){var t=cellT((f.grid[r]||[])[c]);if(t){smp=t;break}}o+='<option value="'+c+'"'+(sel===c?" selected":"")+'>'+E("عمود "+(c+1)+(labs[c]?": "+labs[c]:"")+(smp?" ("+smp.slice(0,18)+")":""))+'</option>'}return o};
  var rows=rowsFrom(f).slice(0,8);
  return '<div class="bc-map"><div class="bc-map-h">الأعمدة اللي اتقرت من الملف <small>غيّر أي عمود لو اتقرا غلط، والنتيجة بتتحدث على طول</small></div><div class="fgrid tbx-fgrid bc-mgrid">'+
   '<div class="fld"><label>رقم الحساب</label><select class="inp" onchange="igBcMap(\'code\',this.value)">'+opts(m.code,2)+'</select></div>'+
   '<div class="fld"><label>اسم الحساب</label><select class="inp" onchange="igBcMap(\'name\',this.value)">'+opts(m.name,true)+'</select></div>'+
   '<div class="fld"><label>شكل الرصيد في الملف</label><select class="inp" onchange="igBcMap(\'mode\',this.value)"><option value="drcr"'+(m.mode==="drcr"?" selected":"")+'>عمودين مدين ودائن</option><option value="net"'+(m.mode==="net"?" selected":"")+'>عمود رصيد واحد</option></select></div>'+
   (m.mode==="drcr"?'<div class="fld"><label>الرصيد الختامي مدين</label><select class="inp" onchange="igBcMap(\'dr\',this.value)">'+opts(m.dr,true)+'</select></div><div class="fld"><label>الرصيد الختامي دائن</label><select class="inp" onchange="igBcMap(\'cr\',this.value)">'+opts(m.cr,true)+'</select></div>'
    :'<div class="fld"><label>عمود الرصيد الختامي</label><select class="inp" onchange="igBcMap(\'net\',this.value)">'+opts(m.net,true)+'</select></div><div class="fld"><label>عمود طبيعة الرصيد (مدين/دائن)</label><select class="inp" onchange="igBcMap(\'nat\',this.value)">'+opts(m.nat,true)+'</select></div><div class="fld"><label>الإشارة</label><label class="bc-chk"><input type="checkbox"'+(m.flip?" checked":"")+' onchange="igBcMap(\'flip\',this.checked)"> اعكس الإشارة (الموجب دائن)</label></div>')+
   '</div><div class="bc-prev-h">أول '+rows.length+' سطور زي ما اتقرت</div><div class="mrc-wrap bc-pw" data-igmx-off="1"><table class="prc-t bc-pt"><thead><tr><th>سطر</th><th>رقم الحساب</th><th>اسم الحساب</th><th>مدين</th><th>دائن</th></tr></thead><tbody>'+
   (rows.map(function(r){return '<tr><td class="ix">'+(r.i+1)+'</td><td class="cd">'+E(r.code||"—")+'</td><td class="nm">'+E(r.name)+'</td><td class="n">'+M(r.dr)+'</td><td class="n">'+M(r.cr)+'</td></tr>'}).join("")||'<tr><td colspan="5" style="padding:14px;color:#b42318">مفيش ولا سطر اتقرا بالأعمدة دي</td></tr>')+'</tbody></table></div>'+
   '<div class="bc-map-f"><button type="button" class="btn ghost sm" onclick="igBcMapReset()">↺ رجّع القراءة التلقائية</button></div></div>'}
var CSS='.bc .bc-up{display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:#fff;border:1.5px dashed #c9a227;border-radius:12px;padding:12px 14px;margin-bottom:12px}.bc .bc-up.has{border-style:solid;border-color:#dfe6f0}.bc .bc-up .ic{font-size:26px}.bc .bc-up .tx{flex:1 1 240px;min-width:0}.bc .bc-up .tx b{display:block;color:#0f2a52;font-size:14px;font-weight:900;word-break:break-all}.bc .bc-up .tx small{display:block;color:#5b6577;font-size:12px;font-weight:600;margin-top:2px;line-height:1.6}.bc .bc-up .acts{display:flex;gap:8px;flex-wrap:wrap}.bc .bc-file{position:relative;overflow:hidden}.bc .bc-file input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%}'+
'#content .bc table.bc-t thead th.cp{background:#cfe0f5!important;color:#0f2a52!important}#content .bc table.bc-t thead th.cf{background:#f6dfa8!important;color:#5a3a00!important}#content .bc table.bc-t tbody td.cp{background:#eef4fc!important}#content .bc table.bc-t tbody td.cf{background:#fdf4e1!important}#content .bc table.bc-t tbody tr.tot td.cp{background:#c9ddf3!important}#content .bc table.bc-t tbody tr.tot td.cf{background:#f3dca4!important}html body .prc.prc.bc table.prc-t td.nm small.bc-pair{color:#8a5300;font-weight:700;white-space:normal;line-height:1.55;margin-top:3px}html body .prc.prc.bc table.bc-t td.nm{min-width:250px}.bc .bc-st{display:inline-block;border-radius:999px;padding:2px 9px;font-size:11px;font-weight:800;white-space:nowrap;margin:1px 2px}.bc .bc-st.ok{background:#e7f6ec;color:#0f5132}.bc .bc-st.bad{background:#fdecea;color:#b42318}.bc .bc-st.warn{background:#fff4e0;color:#8a5300}.bc .bc-st.app{background:#eaf1fb;color:#174a8b}.bc .bc-st.grp{background:#f1f3f7;color:#4a5568}.bc .bc-st.nm{background:#f6f0ff;color:#5b3a9a}'+
'html body .prc.prc.bc table.prc-t td.nm small{display:block;color:#7a8496;font-weight:600;font-size:11px;margin-top:2px}html body .prc.prc.bc table.prc-t th small{display:block;font-weight:700;font-size:10.5px;color:#5b6577}html body .prc.prc.bc table.prc-t tr.grp>td{background:#f5f7fb;color:#4a5568}html body .prc.prc.bc table.prc-t tr.grp>td.nm{font-weight:900}html body .prc.prc.bc table.prc-t td.cd{direction:ltr;white-space:nowrap;font-variant-numeric:tabular-nums}html body .prc.prc.bc table.prc-t td.ix{color:#8a94a6;width:34px}html body .prc.prc.bc table.prc-t td.stc{white-space:nowrap}html body .prc.prc.bc .prc-kpis{grid-template-columns:repeat(5,minmax(0,1fr))}html body .prc.prc.bc .prc-kpis .k.app{border-right-color:#2f6fd0;background:#f3f7fd}html body .prc.prc.bc .prc-kpis .k.warn{border-right-color:#d4a017;background:#fffaf0}html body .prc.prc.bc .prc-kpis .k b small{font-size:11px;color:#5b6577;font-weight:700}'+
'.bc .bc-map{background:#fbfcfe;border:1px solid #dfe6f0;border-radius:12px;padding:12px 14px;margin:0 0 12px}.bc .bc-map-h{font-weight:900;color:#0f2a52;font-size:14px;margin-bottom:8px}.bc .bc-map-h small{display:block;font-weight:600;color:#5b6577;font-size:12px;margin-top:2px}.bc .bc-prev-h{font-weight:800;color:#0f2a52;font-size:12.5px;margin:10px 0 6px}.bc .bc-map-f{margin-top:8px}.bc .bc-chk{display:inline-flex;align-items:center;gap:6px;font-weight:700;font-size:12.5px;padding-top:6px}.bc .bc-busy{padding:22px;text-align:center;color:#0f2a52;font-weight:800}.bc .bc-err{background:#fdecea;border:1px solid #f5c2bd;color:#8a1c12;border-radius:10px;padding:10px 12px;margin-bottom:10px;font-weight:700;font-size:13px}.bc .bc-help{background:#fffbea;border:1px solid #ecd9a3;border-radius:12px;padding:12px 14px;font-size:13px;line-height:1.9;color:#4a3b0c}.bc .bc-help b{color:#0f2a52}.bc .bc-flt{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px;align-items:center}.bc .bc-flt .bc-pf{display:inline-flex;align-items:center;user-select:none;border:1px solid #dfe6f0;background:#fff;border-radius:999px;padding:5px 12px;font-weight:800;font-size:12px;color:#0f2a52;cursor:pointer;font-family:inherit}.bc .bc-flt .bc-pf.on{background:#0f2a52;color:#fff;border-color:#0f2a52}#content .bc-flt>.bc-pf{background:#fff!important;background-image:none!important;color:#0f2a52!important;border:1px solid #dfe6f0!important;box-shadow:none!important;min-height:32px!important;height:auto!important;border-radius:999px!important;padding:5px 12px!important;font-size:12px!important;transform:none!important}#content .bc-flt>.bc-pf.on{background:#0f2a52!important;color:#fff!important;border-color:#0f2a52!important}#content .bc-flt>.bc-pf:hover:not(.on){background:#f3f6fb!important}.bc .bc-flt .bc-pf i{font-style:normal;opacity:.75;margin-inline-start:4px}.bc .bc-flt input{flex:1 1 180px;min-width:150px;max-width:280px}'+
'@media(max-width:760px){html body .prc.prc.bc .prc-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.bc .mrc-wrap .bc-t{min-width:1060px}.bc .bc-pw .bc-pt{min-width:560px}.bc .bc-up .acts{width:100%}.bc .bc-up .acts .btn{flex:1 1 auto}.bc .bc-flt input{max-width:none;flex-basis:100%}}';
window.glRenderBookCmp=function(){loadLS();if(!S.to)S.to=today();var f=S.file;
  var hd='<style>'+CSS+'</style><div class="trade-report prc mrc bc" dir="rtl"><div class="page-head"><div><h2>🔁 مقارنة دفترية</h2><div style="color:var(--text-dim);font-size:12px;margin-top:4px">ميزان البرنامج قصاد ميزان مراجعة من برنامج تاني أو من المراجع — بيقارن الرصيد الختامي لكل حساب ويطلع الفروق. الشاشة قراءة بس ومش بتغيّر أي حاجة</div></div><div class="spacer"></div>'+
   (f?'<button class="btn ghost" onclick="igBcExport(\'pdf\')">🖨 عرض / PDF</button><button class="btn" onclick="igBcExport(\'excel\')">⬇ Excel</button>':"")+'</div>';
  var up='<div class="bc-up'+(f?" has":"")+'"><span class="ic">'+(f?(f.kind==="pdf"?"📄":"📊"):"📥")+'</span><div class="tx">'+(f?'<b>'+E(f.name)+'</b><small>'+(f.kind==="pdf"?"PDF":/\.csv$/i.test(f.name||"")?"CSV":"Excel")+(f.sheets&&f.sheets.length>1?" · شيت «"+E(f.sheet)+"»":"")+" · "+rowsFrom(f).length+" حساب اتقرا"+(f.fileDate?" · تاريخ الميزان في الملف "+DMY(f.fileDate):"")+'</small>':'<b>ارفع ميزان المراجعة اللي عايز تقارن بيه</b><small>Excel (xlsx أو xls أو csv) أدق وأسرع، وPDF شغال لو الملف نصّي مش صورة متصورة. لازم يكون فيه رقم الحساب أو اسمه والرصيد الختامي (مدين ودائن أو عمود رصيد واحد)</small>')+'</div><div class="acts">'+
   '<label class="btn'+(f?" ghost":"")+' bc-file">'+(f?"🔄 ملف تاني":"📂 اختار الملف")+'<input type="file" accept=".xlsx,.xls,.csv,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv" onchange="igBcPick(this)"></label>'+
   (f?'<button class="btn ghost" onclick="igBcToggleMap()">'+(S.showMap?"▲ إخفاء الأعمدة":"⚙ ظبط الأعمدة")+'</button><button class="btn ghost" onclick="igBcClear()">✕ شيل الملف</button>':"")+'</div></div>';
  var sheetSel=f&&f.sheets&&f.sheets.length>1&&f.wb?'<div class="fld"><label>الشيت</label><select class="inp" onchange="igBcSheet(this.value)">'+f.sheets.map(function(s){return '<option'+(s===f.sheet?" selected":"")+'>'+E(s)+'</option>'}).join("")+'</select></div>':"";
  var maxL=1;(glState.accounts||[]).forEach(function(a){var L=Number(a.level_no)||1;if(L>maxL)maxL=L});
  var flt='<div class="card" style="margin-bottom:12px"><div class="body"><div class="fgrid tbx-fgrid">'+
   '<div class="fld"><label>أرصدة البرنامج حتى تاريخ</label><input class="inp" type="date" value="'+E(S.to)+'" onchange="igBcSet(\'to\',this.value||\''+today()+'\')"></div>'+
   '<div class="fld"><label>مستوى المقارنة</label><select class="inp" onchange="igBcSet(\'level\',this.value)"><option value="auto"'+(S.level==="auto"?" selected":"")+'>زي الملف (كل حساب في الملف)</option>'+Array.from({length:maxL},function(_,i){return '<option value="'+(i+1)+'"'+(String(S.level)===String(i+1)?" selected":"")+'>تجميع على المستوى '+(i+1)+'</option>'}).join("")+'</select></div>'+
   '<div class="fld"><label>تجاهل الفروق الأقل من</label><input class="inp" type="number" min="0" step="0.01" value="'+E(S.tol)+'" onchange="igBcSet(\'tol\',this.value)"></div>'+sheetSel+
   '</div></div></div>';
  var html=hd+up;
  if(S.busy)return html+'<div class="bc-busy">⏳ جاري قراءة الملف…</div></div>';
  if(S.err)html+='<div class="bc-err">❌ '+E(S.err)+'</div>';
  if(!f)return html+flt+'<div class="bc-help"><b>الخطوات:</b><br>1. اختار تاريخ أرصدة البرنامج (نفس تاريخ الميزان اللي معاك).<br>2. ارفع الميزان: الشاشة بتلاقي لوحدها عمود رقم الحساب واسمه والرصيد الختامي (آخر مدين ودائن، أو عمود «رصيد آخر المدة»).<br>3. بتقارن كل حساب بالكود، ولو الكود مش موجود بتحاول بالاسم، وبتطلع: مطابق، فيه فرق، في الملف بس، في البرنامج بس.<br>4. لو عمود اتقرا غلط، دوس «ظبط الأعمدة» واختار الصح.<br><br>💡 تقدر ترفع ميزان البرنامج نفسه (Excel من شاشة ميزان المراجعة) عشان تجرّب.</div></div>';
  html+=flt+(S.showMap?mapHtml():"");
  var d=null;try{d=compute()}catch(e){console.warn(e);html+='<div class="bc-err">❌ حصلت مشكلة في المقارنة: '+E(e&&e.message||e)+'</div>'}
  if(!d)return html+'</div>';
  var c=d.cnt;
  html+='<div class="cb-scope">'+chips(d).map(function(x){return '<span class="fchip">'+E(x)+'</span>'}).join("")+'</div>'+
   '<div class="prc-kpis"><div class="k ok"><span>حسابات مطابقة</span><b>'+c.ok+'</b></div><div class="k '+(c.bad?"bad":"ok")+'"><span>حسابات فيها فرق</span><b>'+c.bad+'</b></div><div class="k '+(c.file?"warn":"ok")+'"><span>في الملف بس</span><b>'+c.file+'</b></div><div class="k '+(c.app?"app":"ok")+'"><span>في البرنامج بس</span><b>'+c.app+'</b></div><div class="k '+(d.absD?"bad":"ok")+'"><span>مجموع الفروق (بدون إشارة)</span><b>'+M(d.absD)+'</b></div></div>'+
   (c.bad+c.file+c.app?"":'<div class="prc-ok">✔ مفيش فروق: الميزان اللي في الملف مطابق لميزان البرنامج حتى '+E(DMY(d.to))+'</div>');
  var fb=[["diff","الفروق بس",c.bad+c.file+c.app],["all","الكل",d.rows.length],["bad","فيه فرق",c.bad],["file","في الملف بس",c.file],["app","في البرنامج بس",c.app],["ok","مطابق",c.ok]];if(c.grp)fb.push(["grp","المجموعات",c.grp]);
  html+='<div class="bc-flt">'+fb.map(function(x){return '<span role="button" tabindex="0" class="bc-pf'+(S.show===x[0]?" on":"")+'" onclick="igBcSet(\'show\',\''+x[0]+'\')">'+x[1]+'<i>'+x[2]+'</i></span>'}).join("")+'<input class="inp" type="search" placeholder="🔍 بحث برقم أو اسم الحساب" value="'+E(S.q)+'" oninput="igBcSearch(this.value)"></div>'+
   '<div class="prc-wrap mrc-wrap" data-igmx-off="1" id="igBcTable">'+tableHtml(d,true)+'</div>'+
   (c.grp||d.dup?'<div class="tbx-note">'+(c.grp?'صفوف «مجموعة» حسابات رئيسية ليها حسابات فرعية في الملف، بتتعرض للمراجعة ومش داخلة في الإجمالي عشان الرصيد ميتحسبش مرتين.':"")+(d.dup?" فيه "+d.dup+" سطر مكرر في الملف لنفس الحساب واتجمعوا.":"")+'</div>':"")+'</div>';
  return html};
window.igBcExport=function(fmt){var d=null;try{d=compute()}catch(e){}if(!d){T("ارفع الملف الأول","err");return}var cn="";try{cn=glCurrentCompanyName()}catch(e){}
  var title="مقارنة دفترية";var list=fmt==="excel"?d.rows:shown(d);
  var st='body{font-family:Cairo,CairoEmb,Tahoma,Arial,sans-serif;color:#111;margin:0;padding:14px}h1{margin:0 0 4px;font-size:17px;color:#0f2a52}.sub{font-size:11px;color:#444;margin-bottom:8px}.chips span{display:inline-block;border:1px solid #d4a017;border-radius:10px;padding:1px 8px;margin:0 0 4px 4px;font-size:10px;font-weight:700}.kp{margin:6px 0 10px;font-size:11px;font-weight:800}.kp span{display:inline-block;margin-left:14px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #c3d5ee;padding:5px 7px;text-align:center;font-weight:700;font-size:10.5px}thead th{background:#dbe7f7;color:#0f2a52}thead{display:table-header-group}tr.tot td{background:#d9f2e1;color:#0f5132;font-weight:900}tr.grp td{background:#f3f5f9;color:#555}td.nm{text-align:right}td.n,td.cd{direction:ltr;white-space:nowrap}td.df{color:#b42318}th.cp{background:#cfe0f5}th.cf{background:#f6dfa8}td.cp{background:#eef4fc}td.cf{background:#fdf4e1}tr.tot td.cp{background:#c9ddf3}tr.tot td.cf{background:#f3dca4}tr{break-inside:avoid}@media print{@page{size:A4 landscape;margin:8mm}body{padding:0}}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}';
  var th='<tr><th>#</th><th>رقم الحساب</th><th>اسم الحساب</th>'+(fmt==="excel"?'<th>الاسم في الملف</th>':'')+'<th class="cp">البرنامج مدين</th><th class="cp">البرنامج دائن</th><th class="cf">الملف مدين</th><th class="cf">الملف دائن</th><th>الفرق (البرنامج − الملف)</th><th>الحالة</th></tr>';
  var stx=function(r){return(ST[r.st]||ST.ok)[0]+(r.grp?" (مجموعة)":"")+(r.how==="name"||r.how==="name2"?" (بالاسم)":"")};
  var tr=list.map(function(r,i){return '<tr'+(r.grp?' class="grp"':'')+'><td>'+(i+1)+'</td><td class="cd">'+E(r.code||"")+'</td><td class="nm">'+E(r.name||"")+'</td>'+(fmt==="excel"?'<td class="nm">'+E(r.fname||"")+'</td>':'')+'<td class="n cp">'+M(r.adr)+'</td><td class="n cp">'+M(r.acr)+'</td><td class="n cf">'+M(r.fdr)+'</td><td class="n cf">'+M(r.fcr)+'</td><td class="n'+(Math.abs(r.d)<0.005?"":" df")+'">'+M(r.d)+'</td><td>'+stx(r)+'</td></tr>'}).join("");
  var tt='<tr class="tot"><td></td><td></td><td>الإجمالي</td>'+(fmt==="excel"?'<td></td>':'')+'<td class="n cp">'+M(d.tot.adr)+'</td><td class="n cp">'+M(d.tot.acr)+'</td><td class="n cf">'+M(d.tot.fdr)+'</td><td class="n cf">'+M(d.tot.fcr)+'</td><td class="n">'+M(d.tot.d)+'</td><td></td></tr>';
  var c=d.cnt;var kp='<div class="kp"><span>مطابق: '+c.ok+'</span><span>فيه فرق: '+c.bad+'</span><span>في الملف بس: '+c.file+'</span><span>في البرنامج بس: '+c.app+'</span><span>مجموع الفروق: '+M(d.absD)+'</span></div>';
  var html='<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>'+title+'</title><style>'+st+'</style></head><body><h1>🔁 '+title+'</h1><div class="sub">'+E(cn)+'</div><div class="chips">'+chips(d).map(function(x){return '<span>'+E(x)+'</span>'}).join("")+(fmt!=="excel"&&S.show!=="all"?'<span>العرض: '+({diff:"الفروق بس",bad:"فيه فرق",file:"في الملف بس",app:"في البرنامج بس",ok:"مطابق",grp:"المجموعات"}[S.show]||"")+'</span>':"")+'</div>'+kp+'<table><thead>'+th+'</thead><tbody>'+(tr||'<tr><td colspan="'+(fmt==="excel"?10:9)+'">مفيش فروق</td></tr>')+tt+'</tbody></table></body></html>';
  var nm=igSafeFileName("مقارنة_دفترية_"+d.to);
  if(fmt==="excel"){igSaveXlsx(html,nm);T("تم تجهيز ملف Excel")}else openReportPreview(html,title)};
})();
