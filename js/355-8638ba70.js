/* igBkMatch — مطابقة كشف البنك
   - بترفع كشف البنك (Excel أو CSV أو لصق من Excel) وتربط أعمدته مرة واحدة لكل بنك
   - البرنامج بيقارن سطور الكشف بنفس حركات «كشف حساب بنك» (سندات البنك + قيود الأستاذ المش مربوطة بسند)
   - النتيجة: مطابق / في الكشف بس / في البرنامج بس / مكرر محتمل + تسوية الرصيد
   - بيقرا الحركات بس ومش بيعدل أي سند أو قيد. الربط اليدوي بيتحفظ في جدول bank_stmt_links (لو الجدول مش موجود بيتحفظ على الجهاز) */
(function(){
  if(window.__igBkMatch)return;window.__igBkMatch=1;
  var PG="bankStmtMatch",TT="مطابقة كشف البنك",CR="البنوك · مطابقة كشف البنك مع حركات البرنامج";
  var esc=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
  var M=function(v){try{return treasuryStmtMoney(v)}catch(e){return(Number(v)||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}};
  var EPS=.005;
  function dmy(d){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(d||""));return m?m[3]+"/"+m[2]+"/"+m[1]:String(d||"")}
  function toast2(m,k){try{toast(m,k)}catch(e){}}
  function co(){try{return String(CUR_CO||"01")}catch(e){return"01"}}
  function dayN(s){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(s||""));return m?Date.UTC(+m[1],+m[2]-1,+m[3])/864e5:NaN}
  function addDays(s,n){var d=dayN(s);if(isNaN(d))return s;return new Date((d+n)*864e5).toISOString().slice(0,10)}
  function ymdLocal(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}

  /* ---------- الحالة ---------- */
  var S=window.__igBkMState={bank:"",from:"",to:"",tol:3,tab:"all",q:"",busy:false,err:"",
    file:null,   /* {name,sheets:[{name,grid}],sheet} */
    map:null,    /* ربط الأعمدة */
    stmt:null,   /* سطور الكشف بعد القراءة */
    res:null,tok:0};

  /* ---------- قراءة الأرقام والتواريخ ---------- */
  var AD="٠١٢٣٤٥٦٧٨٩",PD="۰۱۲۳۴۵۶۷۸۹";
  function normDigits(s){return String(s==null?"":s).replace(/[٠-٩]/g,function(c){return AD.indexOf(c)}).replace(/[۰-۹]/g,function(c){return PD.indexOf(c)})}
  function parseNum(v){
    if(v==null||v==="")return null;
    if(typeof v==="number")return isFinite(v)?v:null;
    var s=normDigits(v).replace(/\u00a0/g," ").trim();if(!s)return null;
    var neg=false,low=s.toLowerCase();
    if(/\bdr\b|مدين|\bd$/i.test(low))neg=true;
    s=s.replace(/٫/g,".").replace(/[٬,'\s]/g,"");
    if(/^\(.*\)$/.test(s)){neg=true;s=s.slice(1,-1)}
    if(/-$/.test(s)){neg=true;s=s.slice(0,-1)}
    if(/^-/.test(s)){neg=!neg;s=s.slice(1)}
    s=s.replace(/[^0-9.]/g,"");
    if(!s||s==="."||(s.match(/\./g)||[]).length>1)return null;
    var n=parseFloat(s);if(!isFinite(n))return null;return neg?-n:n}
  var MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,sept:9,oct:10,nov:11,dec:12,"يناير":1,"فبراير":2,"مارس":3,"ابريل":4,"أبريل":4,"مايو":5,"يونيو":6,"يوليو":7,"اغسطس":8,"أغسطس":8,"سبتمبر":9,"اكتوبر":10,"أكتوبر":10,"نوفمبر":11,"ديسمبر":12};
  function okYmd(y,m,d){if(y<100)y+=2000;if(m<1||m>12||d<1||d>31||y<1990||y>2100)return"";var t=new Date(Date.UTC(y,m-1,d));if(t.getUTCMonth()!==m-1)return"";return y+"-"+String(m).padStart(2,"0")+"-"+String(d).padStart(2,"0")}
  function parseDate(v,fmt){
    if(v==null||v==="")return"";
    if(v instanceof Date){if(isNaN(v))return"";return ymdLocal(new Date(v.getTime()+432e5))}
    if(typeof v==="number"){if(v>20000&&v<80000){var t=new Date(Date.UTC(1899,11,30)+Math.round(v)*864e5);return t.toISOString().slice(0,10)}return""}
    var s=normDigits(v).trim();if(!s)return"";
    var m=/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/.exec(s);if(m)return okYmd(+m[1],+m[2],+m[3]);
    m=/^(\d{1,2})[-\/.\s](\d{1,2})[-\/.\s](\d{2,4})\b/.exec(s);
    if(m){var a=+m[1],b=+m[2],y=+m[3];if(fmt==="mdy")return okYmd(y,a,b)||okYmd(y,b,a);return okYmd(y,b,a)||okYmd(y,a,b)}
    m=/^(\d{1,2})[-\/\s]*([A-Za-z\u0600-\u06FF]{3,9})[-\/\s,]*(\d{2,4})/.exec(s);
    if(m){var k=m[2].toLowerCase(),mo=MON[k]||MON[k.slice(0,3)];if(mo)return okYmd(+m[3],mo,+m[1])}
    m=/^([A-Za-z]{3,9})[-\/\s]+(\d{1,2})[,\s]+(\d{4})/.exec(s);
    if(m){var mo2=MON[m[1].toLowerCase().slice(0,3)];if(mo2)return okYmd(+m[3],mo2,+m[2])}
    return""}
  function guessFmt(vals){var d=0,x=0;vals.forEach(function(v){if(typeof v!=="string")return;var m=/^\s*(\d{1,2})[-\/.](\d{1,2})[-\/.]\d{2,4}/.exec(normDigits(v));if(!m)return;if(+m[1]>12)d++;if(+m[2]>12)x++});return x>d?"mdy":"dmy"}

  /* ---------- أعمدة الكشف ---------- */
  function nrm(s){return normDigits(s).toLowerCase().replace(/[\u064B-\u0652\u0640]/g,"").replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/[^a-z0-9\u0600-\u06FF]+/g," ").trim()}
  var KEYS={
    vdate:["تاريخ القيمه","تاريخ الاستحقاق","value date","valuedate","val date","value dt"],
    date:["تاريخ العمليه","تاريخ الحركه","تاريخ القيد","التاريخ","تاريخ","date","transaction date","trans date","txn date","posting date","post date","booking date","entry date"],
    desc:["البيان","الوصف","التفاصيل","بيان العمليه","بيان","الشرح","description","narrative","narration","details","particulars","transaction details","remarks","memo"],
    ref:["رقم المرجع","المرجع","مرجع","رقم الشيك","رقم العمليه","رقم المستند","reference","ref","ref no","reference no","cheque no","check no","chq no","cheque","document no","doc no"],
    cr:["دائن","ايداع","ايداعات","الايداعات","وارد","اضافه","credit","credits","deposit","deposits","cr","money in","credit amount","paid in"],
    dr:["مدين","سحب","مسحوبات","المسحوبات","منصرف","خصم","debit","debits","withdrawal","withdrawals","dr","money out","debit amount","paid out"],
    amt:["المبلغ","مبلغ","القيمه","قيمه العمليه","amount","transaction amount","amt"],
    typ:["نوع الحركه","نوع العمليه","مدين دائن","dr cr","cr dr","type","d c"],
    bal:["الرصيد","رصيد","الرصيد بعد العمليه","balance","running balance","ledger balance","available balance","closing balance"]};
  var FLD=[["date","تاريخ العملية",1],["vdate","تاريخ القيمة",0],["desc","البيان",0],["ref","المرجع / رقم الشيك",0],["cr","إيداع (دائن)",0],["dr","سحب (مدين)",0],["amt","مبلغ واحد بالإشارة",0],["typ","نوع الحركة (مدين/دائن)",0],["bal","الرصيد",0]];
  function scoreCell(txt,key){var t=nrm(txt);if(!t||t.length>40)return 0;var best=0;KEYS[key].forEach(function(k){if(t===k)best=Math.max(best,3);else if(t.indexOf(k)===0||t.slice(-k.length)===k)best=Math.max(best,k.length>3?2:0);else if(k.length>3&&t.indexOf(k)>=0)best=Math.max(best,1)});return best}
  function headerScore(row){var hit={};(row||[]).forEach(function(c){Object.keys(KEYS).forEach(function(k){if(scoreCell(c,k))hit[k]=1})});return Object.keys(hit).length}
  function findHeader(grid){var bi=-1,bs=1;for(var i=0;i<Math.min(grid.length,40);i++){var s=headerScore(grid[i]);if(s>bs){bs=s;bi=i}}return{row:bi,score:bs}}
  function guessMap(grid,hr){
    var head=hr>=0?grid[hr]||[]:[],used={},map={hr:hr,fmt:"dmy",sign:"cr"};
    ["vdate","date","cr","dr","bal","ref","typ","desc","amt"].forEach(function(k){
      var bi=-1,bs=0;head.forEach(function(c,i){if(used[i])return;var s=scoreCell(c,k);if(k==="date"&&/قيمه|value|استحقاق/.test(nrm(c)))s=0;if(k==="amt"&&/date|تاريخ/.test(nrm(c)))s=0;if(s>bs){bs=s;bi=i}});
      map[k]=bi;if(bi>=0)used[bi]=1});
    if(map.date<0&&map.vdate>=0){map.date=map.vdate;map.vdate=-1}
    if(map.cr>=0||map.dr>=0)map.amt=-1;
    var body=grid.slice(hr+1,hr+200);
    if(map.date>=0)map.fmt=guessFmt(body.map(function(r){return r[map.date]}));
    return map}
  function colName(grid,map,i){var h=map.hr>=0?(grid[map.hr]||[])[i]:"";h=String(h==null?"":h).trim();return colLetter(i)+" · "+(h||"عمود "+colLetter(i))}
  function colLetter(i){var s="";i++;while(i>0){var r=(i-1)%26;s=String.fromCharCode(65+r)+s;i=Math.floor((i-1)/26)}return s}
  function sigOf(grid,hr){return hr<0?"":(grid[hr]||[]).map(function(c){return nrm(c)}).join("|")}

  var FEE=/عمول|مصاريف|مصروفات|رسوم|رسم |دمغه|دمغة|فوائد|فائده|فايده|ضريبه|ضريبة|اشتراك|كشف حساب|fee|fees|charge|charges|commission|comm\b|interest|stamp|tax|vat/i;
  var SKIP=/^(الاجمالي|اجمالي|الاجماليات|الرصيد الافتتاحي|رصيد افتتاحي|رصيد اول|رصيد سابق|رصيد منقول|الرصيد السابق|total|totals|opening balance|balance b\/f|balance brought forward|closing balance|رصيد ختامي|الرصيد الختامي|رصيد اخر)/;
  function parseStmt(grid,map){
    var out=[],open=null,lastBal=null,firstBal=null,skipped=0;
    for(var i=map.hr+1;i<grid.length;i++){
      var r=grid[i]||[];if(!r.some(function(c){return String(c==null?"":c).trim()!==""}))continue;
      var g=function(k){return map[k]>=0?r[map[k]]:""};
      var dsc=String(g("desc")==null?"":g("desc")).trim(),rf=String(g("ref")==null?"":g("ref")).trim();
      var d=parseDate(g("date"),map.fmt),vd=map.vdate>=0?parseDate(g("vdate"),map.fmt):"";
      if(!d&&vd)d=vd;
      var cr=0,dr=0;
      if(map.cr>=0||map.dr>=0){var a=parseNum(g("cr")),b=parseNum(g("dr"));if(a)(a>0?cr+=a:dr+=-a);if(b)(b>0?dr+=b:cr+=-b)}
      else if(map.amt>=0){var v=parseNum(g("amt"));if(v){if(map.typ>=0){var tp=nrm(g("typ"));var isCr=/دائن|ايداع|credit|^cr|^c$/.test(tp),isDr=/مدين|سحب|debit|^dr|^d$/.test(tp);if(isCr)cr=Math.abs(v);else if(isDr)dr=Math.abs(v);else if(map.sign==="dr")(v>0?dr=v:cr=-v);else(v>0?cr=v:dr=-v)}else if(map.sign==="dr")(v>0?dr=v:cr=-v);else(v>0?cr=v:dr=-v)}}
      var bal=map.bal>=0?parseNum(g("bal")):null;
      var txt=nrm(dsc||rf);
      if(!d||(cr<EPS&&dr<EPS)){
        if(bal!=null&&SKIP.test(txt)&&/افتتاح|اول|سابق|منقول|opening|b\/f|brought/.test(txt)&&open==null)open=bal;
        if(d||dsc||cr||dr)skipped++;continue}
      if(SKIP.test(txt)){skipped++;continue}
      var amt=Math.round((cr-dr)*100)/100;
      if(Math.abs(amt)<EPS){skipped++;continue}
      var row={i:out.length,line:i+1,date:d,vdate:vd&&vd!==d?vd:"",desc:dsc,ref:rf,amt:Math.abs(amt),inc:amt>0,bal:bal};
      if(bal!=null){if(firstBal==null)firstBal={bal:bal,amt:amt};lastBal=bal}
      out.push(row)}
    out.forEach(function(r){r.k=[r.date,r.inc?"+":"-",r.amt.toFixed(2),nrm(r.desc).slice(0,40),nrm(r.ref)].join("|")});
    var cnt={};out.forEach(function(r){cnt[r.k]=(cnt[r.k]||0)+1;r.k+="#"+cnt[r.k]});
    return{rows:out,open:open,firstBal:firstBal,skipped:skipped}}

  /* ---------- التخزين على الجهاز ---------- */
  function lsKey(b){return"igBkMatch:"+co()+":"+b}
  function lsGet(b){try{return JSON.parse(localStorage.getItem(lsKey(b))||"null")||{}}catch(e){return{}}}
  function lsSet(b,o){try{localStorage.setItem(lsKey(b),JSON.stringify(o))}catch(e){toast2("الكشف كبير على ذاكرة الجهاز، هيفضل مفتوح لحد ما تقفل الصفحة بس","err")}}
  function saveState(){if(!S.bank)return;var o=lsGet(S.bank);o.map=S.map||o.map||null;o.maps=o.maps||{};if(S.map&&S.map.sig)o.maps[S.map.sig]=S.map;
    if(S.stmt){o.stmt={name:S.stmt.name,rows:S.stmt.rows,open:S.stmt.open,firstBal:S.stmt.firstBal,skipped:S.stmt.skipped,at:S.stmt.at}}else delete o.stmt;
    o.tol=S.tol;lsSet(S.bank,o)}
  /* الربط اليدوي: في قاعدة البيانات (جدول bank_stmt_links)، ولو الجدول مش موجود يفضل على الجهاز */
  var LNK={};/* bank -> {rows:[{id,s,a}],db:bool} */
  function localLinks(){return(lsGet(S.bank).links)||[]}
  function setLocalLinks(a){var o=lsGet(S.bank);if(a&&a.length)o.links=a;else delete o.links;lsSet(S.bank,o)}
  function links(){var c=LNK[S.bank];return c?c.rows:localLinks()}
  function uName(){try{var u=typeof curU==="function"&&curU()||{};return String(u.name||u.username||"")||null}catch(e){return null}}
  function dbOk(){return typeof sb!=="undefined"&&sb&&typeof sb.from==="function"}
  function tblMissing(e){var t=String((e&&(e.code||""))+" "+(e&&e.message||""));return/42P01|PGRST205|bank_stmt_links/.test(t)&&/exist|find|schema|42P01|PGRST205/i.test(t)}
  async function loadLinks(force){var b=S.bank;if(!b)return;if(LNK[b]&&!force)return;
    if(!dbOk()){LNK[b]={rows:localLinks(),db:false};return}
    var q=await sb.from("bank_stmt_links").select("id,stmt_keys,app_ids,created_at").eq("bank_code",b).order("created_at",{ascending:true});
    if(q.error){if(tblMissing(q.error)){LNK[b]={rows:localLinks(),db:false};return}throw q.error}
    var rows=(q.data||[]).map(function(r){return{id:r.id,s:r.stmt_keys||[],a:r.app_ids||[]}});
    /* نقل أي ربط قديم كان على الجهاز للجدول مرة واحدة */
    var loc=localLinks();if(loc.length){var have={};rows.forEach(function(r){r.s.forEach(function(k){have[k]=1})});
      var add=loc.filter(function(l){return l.s&&l.s.length&&l.a&&l.a.length&&!l.s.some(function(k){return have[k]})}).map(function(l){return{bank_code:b,stmt_keys:l.s,app_ids:l.a.map(String),created_by:uName()}});
      if(add.length){var ins=await sb.from("bank_stmt_links").insert(add).select("id,stmt_keys,app_ids");if(ins.error)throw ins.error;(ins.data||[]).forEach(function(r){rows.push({id:r.id,s:r.stmt_keys||[],a:r.app_ids||[]})})}
      setLocalLinks([])}
    LNK[b]={rows:rows,db:true}}
  async function saveLink(sk,ai,sAmt,aAmt){var b=S.bank,c=LNK[b];
    var over=links().filter(function(l){return l.s.some(function(k){return sk.indexOf(k)>=0})||l.a.some(function(id){return ai.indexOf(String(id))>=0})});
    if(!c||!c.db){var arr=localLinks().filter(function(l){return over.indexOf(l)<0&&!l.s.some(function(k){return sk.indexOf(k)>=0})});arr.push({s:sk,a:ai,at:Date.now()});setLocalLinks(arr);LNK[b]={rows:arr,db:false};return}
    var ids=over.map(function(l){return l.id}).filter(Boolean);
    if(ids.length){var d=await sb.from("bank_stmt_links").delete().in("id",ids);if(d.error)throw d.error}
    var ins=await sb.from("bank_stmt_links").insert({bank_code:b,stmt_keys:sk,app_ids:ai.map(String),stmt_amount:sAmt,app_amount:aAmt,created_by:uName()}).select("id").single();if(ins.error)throw ins.error;
    await loadLinks(true)}
  async function dropLink(k){var b=S.bank,c=LNK[b];var hit=links().filter(function(l){return l.s.indexOf(k)>=0});
    if(!c||!c.db){var arr=localLinks().filter(function(l){return l.s.indexOf(k)<0});setLocalLinks(arr);LNK[b]={rows:arr,db:false};return}
    var ids=hit.map(function(l){return l.id}).filter(Boolean);if(ids.length){var d=await sb.from("bank_stmt_links").delete().in("id",ids);if(d.error)throw d.error}
    await loadLinks(true)}

  /* ---------- حركات البرنامج (نفس كشف حساب بنك) ---------- */
  function banks(){var L=[];try{L=treasuryStmtList("bank")}catch(e){L=(state.banks||[]).slice()}return L.filter(function(b){try{return !(typeof chqIsSysBank==="function"&&chqIsSysBank(b))}catch(e){return true}})}
  function bankItem(code){return banks().find(function(b){return String(b.code)===String(code)})}
  async function appRows(item,from,to){
    var gl={available:false,opening:0,periodLines:[]};
    try{gl=await treasuryStmtLoadGL(item.accountId,item.accountCode,from,to)}catch(e){console.warn("bkm gl",e)}
    var op=treasuryStmtOperationalRows(item.code,"bank",from,to,"","all")||[];
    var refs=treasuryStmtPostedRefs(),linked=function(l){return refs.ids.has(String(l.entry_id))||refs.nos.has(String(l.no||""))};
    var out=op.map(function(r){var e=r.source||{};return{id:String(r.id),date:String(r.date||"").slice(0,10),mdate:String(r.mdate||"").slice(0,10),ts:r.ts||0,no:r.no,ref:r.ref||"",party:r.party||"",desc:r.desc||"",method:r.method||"",amount:Number(r.amount)||0,inc:!!r.incoming,posted:!!r.posted,isGl:false,
      kind:e.entryKind==="transfer"?"ح-":e.direction==="in"?"ت-":"د-",chq:[e.chequeNo,e.refNo,e.method==="bank"?e.no:"",r.ref].filter(Boolean).map(String)}});
    if(gl.available){var by=new Map;(gl.periodLines||[]).forEach(function(l){if(linked(l))return;var g=by.get(l.entry_id)||{id:"gl:"+l.entry_id,date:String(l.date||"").slice(0,10),ts:l.ts||0,no:l.no||"—",desc:l.desc||"",net:0};g.net+=l.net;by.set(l.entry_id,g)});
      by.forEach(function(g){if(Math.abs(g.net)<EPS)return;out.push({id:g.id,date:g.date,mdate:"",ts:g.ts,no:g.no,ref:"",party:"",desc:g.desc||"قيد أستاذ عام",method:"قيد GL",amount:Math.abs(g.net),inc:g.net>0,posted:true,isGl:true,kind:"",chq:[]})})}
    out.forEach(function(r){r.amount=Math.round(r.amount*100)/100});
    return{rows:out,gl:gl}}
  async function appClosing(item,from,to,periodRows,gl){
    var net=function(r){return r.inc?r.amount:-r.amount},sum=function(a){return a.reduce(function(t,r){return t+net(r)},0)};
    var prior=from?(treasuryStmtOperationalRows(item.code,"bank","",treasuryStmtPrevDay(from),"","all")||[]).map(function(r){return{amount:Number(r.amount)||0,inc:!!r.incoming,posted:!!r.posted}}):[];
    var open=gl.available?gl.opening+sum(prior.filter(function(r){return!r.posted})):sum(prior)+(Number(item.openingBalance)||0);
    return{open:open,close:open+sum(periodRows)}}
  function appNo(r){return r.isGl?String(r.no):(r.kind||"")+r.no}

  /* ---------- المطابقة ---------- */
  function toks(s){var out=[];String(normDigits(s)).replace(/\d{4,}/g,function(m){out.push(m.replace(/^0+/,""))});return out.filter(function(x){return x.length>=4})}
  function dd(s,a){var sd=[s.date,s.vdate].filter(Boolean),ad=[a.date,a.mdate].filter(Boolean),best=1e9;sd.forEach(function(x){ad.forEach(function(y){var v=Math.abs(dayN(x)-dayN(y));if(v<best)best=v})});return best}
  function nparty(s){return nrm(s).replace(/\s+/g,"")}
  function combos(arr,target,maxK){var res=null;arr=arr.slice(0,12);
    (function rec(start,k,sum,pick){if(res)return;if(k>=2&&Math.abs(sum-target)<.01){res=pick.slice();return}if(k===maxK)return;for(var i=start;i<arr.length;i++){if(sum+arr[i].amt>target+.01&&arr[i].amt>0)continue;pick.push(arr[i]);rec(i+1,k+1,sum+arr[i].amt,pick);pick.pop();if(res)return}})(0,0,0,[]);return res}
  function match(stmtRows,apRows,tol,from,to){
    var st=stmtRows.filter(function(s){return(!from||s.date>=from)&&(!to||s.date<=to)});
    var ap=apRows.slice();
    var sF={},aF={},pairs=[];
    var sBy={},aBy={};st.forEach(function(s){sBy[s.k]=s});ap.forEach(function(a){aBy[a.id]=a});
    /* 0) الربط اليدوي */
    links().forEach(function(L){var ss=(L.s||[]).map(function(k){return sBy[k]}).filter(Boolean),aa=(L.a||[]).map(function(id){return aBy[id]}).filter(Boolean);
      if(!ss.length||!aa.length||ss.some(function(s){return sF[s.k]})||aa.some(function(a){return aF[a.id]}))return;
      ss.forEach(function(s){sF[s.k]=1});aa.forEach(function(a){aF[a.id]=1});pairs.push({st:ss,ap:aa,status:"manual"})});
    /* 1) نفس المبلغ والاتجاه + رقم مرجع/شيك مشترك */
    var cand=[];
    st.forEach(function(s){if(sF[s.k])return;var tk=toks(s.ref+" "+s.desc);if(!tk.length)return;
      ap.forEach(function(a){if(aF[a.id]||a.inc!==s.inc||Math.abs(a.amount-s.amt)>=.01)return;var d=dd(s,a);if(d>Math.max(tol,15))return;
        var at=[];a.chq.forEach(function(c){at=at.concat(toks(c))});if(at.some(function(x){return tk.indexOf(x)>=0}))cand.push({s:s,a:a,d:d})})});
    cand.sort(function(x,y){return x.d-y.d||x.s.i-y.s.i});
    cand.forEach(function(c){if(sF[c.s.k]||aF[c.a.id])return;sF[c.s.k]=1;aF[c.a.id]=1;pairs.push({st:[c.s],ap:[c.a],status:"match",how:"ref",d:c.d})});
    /* 2) نفس المبلغ والاتجاه وأقرب تاريخ في حدود الأيام المسموحة */
    cand=[];
    var pNames={};ap.forEach(function(a){var n=nparty(a.party);if(n&&n.length>=3)pNames[n]=1});pNames=Object.keys(pNames);
    var pScore=function(s,a){var d=nrm(s.desc+" "+s.ref),n=nparty(a.party);if(n&&n.length>=3&&d.indexOf(n)>=0)return-3;
      if(pNames.some(function(x){return x!==n&&d.indexOf(x)>=0}))return 3;return 0};
    st.forEach(function(s){if(sF[s.k])return;ap.forEach(function(a){if(aF[a.id]||a.inc!==s.inc||Math.abs(a.amount-s.amt)>=.01)return;var d=dd(s,a);if(d<=tol)cand.push({s:s,a:a,d:d,sc:d+pScore(s,a)})})});
    cand.sort(function(x,y){return x.sc-y.sc||x.d-y.d||x.s.i-y.s.i||(x.a.date<y.a.date?-1:x.a.date>y.a.date?1:0)});
    cand.forEach(function(c){if(sF[c.s.k]||aF[c.a.id])return;sF[c.s.k]=1;aF[c.a.id]=1;pairs.push({st:[c.s],ap:[c.a],status:"match",how:"amt",d:c.d})});
    /* 3) مجمّع: سطر في الكشف = مجموع 2-4 حركات في البرنامج، أو العكس */
    st.forEach(function(s){if(sF[s.k])return;
      var pool=ap.filter(function(a){return!aF[a.id]&&a.inc===s.inc&&a.amount<s.amt+.01&&dd(s,a)<=tol}).map(function(a){return{a:a,amt:a.amount,d:dd(s,a)}}).sort(function(x,y){return x.d-y.d});
      if(pool.length<2)return;var c=combos(pool,s.amt,4);if(!c)return;
      sF[s.k]=1;c.forEach(function(x){aF[x.a.id]=1});pairs.push({st:[s],ap:c.map(function(x){return x.a}),status:"group"})});
    ap.forEach(function(a){if(aF[a.id])return;if((from&&a.date<from&&(!a.mdate||a.mdate<from))||(to&&a.date>to&&(!a.mdate||a.mdate>to)))return;
      var pool=st.filter(function(s){return!sF[s.k]&&s.inc===a.inc&&s.amt<a.amount+.01&&dd(s,a)<=tol}).map(function(s){return{s:s,amt:s.amt,d:dd(s,a)}}).sort(function(x,y){return x.d-y.d});
      if(pool.length<2)return;var c=combos(pool,a.amount,4);if(!c)return;
      aF[a.id]=1;c.forEach(function(x){sF[x.s.k]=1});pairs.push({st:c.map(function(x){return x.s}),ap:[a],status:"group"})});
    /* 4) الباقي */
    var inP=function(a){var x=a.mdate&&a.mdate!==a.date?[a.date,a.mdate]:[a.date];return x.some(function(d){return(!from||d>=from)&&(!to||d<=to)})};
    var lastSt=st.reduce(function(m,s){return s.date>m?s.date:m},"");
    var apFree=ap.filter(function(a){return!aF[a.id]}),stFree=st.filter(function(s){return!sF[s.k]});
    stFree.forEach(function(s){
      var note=[];
      if(FEE.test(s.desc+" "+s.ref)&&!s.inc)note.push("غالباً مصاريف أو عمولة بنكية مش متسجلة في البرنامج");
      else if(FEE.test(s.desc+" "+s.ref)&&s.inc)note.push("غالباً فوائد أو رد مصاريف مش متسجل في البرنامج");
      else note.push(s.inc?"إيداع في البنك مش متسجل في البرنامج":"سحب من البنك مش متسجل في البرنامج");
      var near=apFree.filter(function(a){return a.inc===s.inc&&Math.abs(a.amount-s.amt)<.01}).sort(function(x,y){return dd(s,x)-dd(s,y)})[0];
      if(near)note.push("فيه حركة بنفس المبلغ في البرنامج بتاريخ "+dmy(near.date)+" ("+appNo(near)+") — فرق "+dd(s,near)+" يوم");
      else{var nb=apFree.filter(function(a){return a.inc===s.inc&&dd(s,a)<=tol&&Math.abs(a.amount-s.amt)<=Math.max(50,s.amt*.02)}).sort(function(x,y){return Math.abs(x.amount-s.amt)-Math.abs(y.amount-s.amt)})[0];
        if(nb)note.push("قريب من حركة "+appNo(nb)+" بمبلغ "+M(nb.amount)+" (فرق "+M(Math.abs(nb.amount-s.amt))+")")}
      pairs.push({st:[s],ap:[],status:"stmt",note:note.join(" · ")})});
    apFree.forEach(function(a){if(!inP(a))return;
      var note=[];
      if(!a.posted)note.push("الحركة مش مترحّلة");
      if(a.isGl)note.push("قيد يدوي في الأستاذ العام على حساب البنك");
      if(lastSt&&a.date>lastSt)note.push("بعد آخر تاريخ في الكشف ("+dmy(lastSt)+")");
      var near=stFree.filter(function(s){return s.inc===a.inc&&Math.abs(a.amount-s.amt)<.01}).sort(function(x,y){return dd(x,a)-dd(y,a)})[0];
      if(near)note.push("فيه سطر بنفس المبلغ في الكشف بتاريخ "+dmy(near.date)+" — فرق "+dd(near,a)+" يوم");
      if(!note.length)note.push(a.inc?"وارد في البرنامج ومش ظاهر في كشف البنك":"منصرف في البرنامج ومش ظاهر في كشف البنك");
      pairs.push({st:[],ap:[a],status:"app",note:note.join(" · ")})});
    /* مكرر محتمل: حركات في البرنامج بنفس الاتجاه والمبلغ والطرف في خلال 7 أيام */
    var apIn=ap.filter(inP),groups=[],seen={};
    apIn.forEach(function(a){if(seen[a.id])return;var g=apIn.filter(function(b){return b.inc===a.inc&&Math.abs(b.amount-a.amount)<.01&&nparty(b.party)===nparty(a.party)&&Math.abs(dayN(b.date)-dayN(a.date))<=7});
      if(g.length<2)return;g.forEach(function(b){seen[b.id]=1});groups.push(g)});
    var dupRows=[];
    groups=groups.map(function(g){g.inBank=st.filter(function(s){return s.inc===g[0].inc&&Math.abs(s.amt-g[0].amount)<.01&&g.some(function(a){return dd(s,a)<=7})}).length;g.strong=g.length>g.inBank;return g}).filter(function(g){return g.strong});
    groups.forEach(function(g,gi){var inBank=g.inBank;
      g.sort(function(x,y){return x.date<y.date?-1:x.date>y.date?1:0}).forEach(function(a){
        var p=pairs.find(function(p){return p.ap.indexOf(a)>=0});
        dupRows.push({st:p&&p.status!=="app"?p.st:[],ap:[a],status:"dup",grp:gi+1,base:p?p.status:"app",
          note:"مجموعة "+(gi+1)+": "+g.length+" حركات في البرنامج بنفس المبلغ "+(a.party?"ونفس الطرف ("+a.party+") ":"")+"في خلال أسبوع، والكشف فيه "+inBank+" بس — غالباً فيه تكرار"})})});
    /* تكرار في الكشف نفسه */
    var stDup=0,sk={};st.forEach(function(s){var k=s.date+"|"+s.inc+"|"+s.amt.toFixed(2)+"|"+nrm(s.desc);sk[k]=(sk[k]||0)+1});Object.keys(sk).forEach(function(k){if(sk[k]>1)stDup+=sk[k]});
    var key=function(p){return(p.st[0]&&p.st[0].date)||(p.ap[0]&&(p.ap[0].mdate&&p.ap[0].mdate>p.ap[0].date?p.ap[0].date:p.ap[0].date))||""};
    pairs.sort(function(x,y){var a=key(x),b=key(y);if(a!==b)return a<b?-1:1;var i=x.st[0]?x.st[0].i:1e9,j=y.st[0]?y.st[0].i:1e9;return i-j});
    return{pairs:pairs,dup:dupRows,groups:groups,st:st,stDup:stDup}}

  /* ---------- الحساب ---------- */
  async function compute(){
    if(!S.bank||!S.stmt||!S.stmt.rows.length){S.res=null;return}
    var item=bankItem(S.bank);if(!item){S.res=null;S.err="البنك مش موجود";return}
    var rows=S.stmt.rows,from=S.from||rows.reduce(function(m,r){return!m||r.date<m?r.date:m},""),to=S.to||rows.reduce(function(m,r){return r.date>m?r.date:m},"");
    var tol=Number(S.tol)||0,tk=++S.tok;S.busy=true;S.err="";paint();
    try{
      try{await loadLinks()}catch(e){console.warn("bkm links",e);toast2("مقدرتش أقرا الربط اليدوي من قاعدة البيانات: "+(e&&e.message||e),"err")}
      var A=await appRows(item,addDays(from,-tol),addDays(to,tol));
      if(tk!==S.tok)return;
      var R=match(rows,A.rows,tol,from,to);
      var inPer=A.rows.filter(function(a){return a.date>=from&&a.date<=to});
      var glP={available:A.gl.available,opening:A.gl.available?A.gl.opening:0};
      if(A.gl.available)(A.gl.periodLines||[]).forEach(function(l){if(String(l.date||"")<from)glP.opening+=l.net});
      var bal=await appClosing(item,from,to,inPer,glP);
      var T={mN:0,mV:0,sN:0,sIn:0,sOut:0,aN:0,aIn:0,aOut:0,dN:0,gN:0,stIn:0,stOut:0,stN:R.st.length};
      R.st.forEach(function(s){if(s.inc)T.stIn+=s.amt;else T.stOut+=s.amt});
      R.pairs.forEach(function(p){if(p.status==="stmt"){T.sN++;p.st.forEach(function(s){s.inc?T.sIn+=s.amt:T.sOut+=s.amt})}
        else if(p.status==="app"){T.aN++;p.ap.forEach(function(a){a.inc?T.aIn+=a.amount:T.aOut+=a.amount})}
        else{T.mN+=p.st.length;p.st.forEach(function(s){T.mV+=s.amt});if(p.status==="group")T.gN++}});
      T.dN=R.dup.length;T.dG=R.groups.length;T.dS=R.groups.filter(function(g){return g.strong}).length;
      /* رصيد الكشف */
      var stPer=R.st,lastB=null,firstB=null;stPer.forEach(function(s){if(s.bal!=null){if(firstB==null)firstB=s;lastB=s}});
      var sOpen=null,sClose=null;
      if(lastB){sClose=lastB.bal;/* الحركات بعد آخر سطر فيه رصيد */}
      if(firstB){sOpen=firstB.bal-(firstB.inc?firstB.amt:-firstB.amt)}
      if(sOpen==null&&S.stmt.open!=null&&(!S.from||S.from<=rows[0].date))sOpen=S.stmt.open;
      if(sOpen!=null&&sClose==null)sClose=sOpen+T.stIn-T.stOut;
      var expect=bal.close+T.sIn-T.sOut-T.aIn+T.aOut;
      var openDiff=sOpen==null?null:Math.round((sOpen-bal.open)*100)/100,diffAll=sClose==null?null:Math.round((sClose-expect)*100)/100;
      S.res={item:item,from:from,to:to,tol:tol,R:R,T:T,app:bal,sOpen:sOpen,sClose:sClose,expect:expect,openDiff:openDiff,diffAll:diffAll,diff:diffAll==null?null:Math.round((diffAll-(openDiff||0))*100)/100,glAvail:A.gl.available,at:new Date};
    }catch(e){console.error(e);S.err="حصلت مشكلة وأنا بجيب حركات البنك: "+(e&&e.message||e);S.res=null}
    finally{if(tk===S.tok){S.busy=false;paint()}}}

  /* ---------- الشاشة ---------- */
  var CSS='<style id="igbm-css">'+
  '.igbm{--nv:#0f2a52;--gd:#c9971c;--ln:#e3e8ef;--mt:#64748b;font-variant-numeric:tabular-nums;color:#0f172a}'+
  '.igbm-hd{display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:linear-gradient(135deg,#0f2a52,#1b3c6e);border-bottom:3px solid #d4a017;border-radius:14px;padding:12px 16px;margin-bottom:10px;color:#fff}'+
  '.igbm-hd .t{display:flex;align-items:center;gap:12px;min-width:0;flex:1 1 320px}'+
  '.igbm-hd .ic{width:42px;height:42px;border-radius:12px;background:rgba(255,255,255,.1);border:1px solid rgba(240,193,75,.55);display:flex;align-items:center;justify-content:center;font-size:21px;flex:none}'+
  '.igbm-hd .h2{margin:0;color:#f5c453;font-size:19px;font-weight:900;line-height:1.3}'+
  '.igbm-hd p{margin:2px 0 0;color:#cbd5e1;font-size:12px;font-weight:600;line-height:1.45}'+
  '.igbm-hd .a{display:flex;gap:6px;flex-wrap:wrap}'+
  '.igbm-hd .a button{height:34px;padding:0 13px;border-radius:9px;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.08);color:#fff;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;white-space:nowrap}'+
  '.igbm-hd .a button:hover{background:rgba(255,255,255,.18)}.igbm-hd .a button:disabled{opacity:.45;cursor:default}'+
  '.igbm-hd .a button.g{background:#f0c14b;border-color:#f0c14b;color:#0f2a52}'+
  '.igbm-box{background:#fff;border:1px solid var(--ln);border-radius:14px;padding:10px 14px;margin-bottom:10px;box-shadow:0 1px 2px rgba(15,42,82,.04)}'+
  '.igbm-flt{display:grid;grid-template-columns:minmax(200px,1.6fr) repeat(3,minmax(130px,1fr)) minmax(170px,1.4fr);gap:8px 12px;align-items:end}'+
  '.igbm .fld label{display:block;font-size:11.5px;font-weight:800;color:#475569;margin-bottom:3px;white-space:nowrap}'+
  '.igbm .fld .inp,.igbm .fld select,.igbm .fld input{width:100%;height:36px;border:1px solid #d5dbe4;border-radius:9px;padding:0 10px;font:inherit;font-size:13px;font-weight:700;background:#fff;color:#0f172a;box-sizing:border-box}'+
  'html body .igbm .fld :is(select,input,.inp):not([type=checkbox]):not(#_#_#_#_#_#_#_#_#_#_#_){height:38px!important;min-height:38px!important;padding:0 10px!important;font-size:13px!important;line-height:normal!important;border-radius:9px!important}'+
  '@media(max-width:760px){html body .igbm .fld :is(select,input,.inp):not([type=checkbox]):not(#_#_#_#_#_#_#_#_#_#_#_){height:40px!important;min-height:40px!important;font-size:14px!important}}'+
  '.igbm-file{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:10px;padding-top:10px;border-top:1px dashed #e3e8ef}'+
  '.igbm-file .nm{display:flex;align-items:center;gap:8px;min-width:0;flex:1 1 260px;font-weight:800;font-size:13px;color:#0f2a52}'+
  '.igbm-file .nm small{color:#64748b;font-weight:700}.igbm-file .bts{display:flex;gap:6px;flex-wrap:wrap}.igbm-file .nm .x{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
  '.igbm-b{height:34px;padding:0 12px;border-radius:9px;border:1px solid #d5dbe4;background:#fff;color:#1e293b;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;gap:5px}'+
  '.igbm-b:hover{background:#f6f8fb}.igbm-b.p{background:#0f2a52;border-color:#0f2a52;color:#fff}.igbm-b.p:hover{background:#163566}.igbm-b.y{background:#fff8e3;border-color:#efd58c;color:#6f4c03}.igbm-b.r{color:#b42318;border-color:#f2cdc9}'+
  '.igbm-b.s{height:28px;padding:0 9px;font-size:11.5px;border-radius:8px}'+
  '.igbm-drop{border:2px dashed #d6c28a;background:linear-gradient(135deg,#fffdf6,#f7f9fc);border-radius:16px;padding:26px 18px;text-align:center}'+
  '.igbm-drop.ov{border-color:#0f2a52;background:#eef3fb}'+
  '.igbm-drop .big{font-size:38px;line-height:1}.igbm-drop h3{margin:8px 0 4px;color:#0f2a52;font-size:17px;font-weight:900}'+
  '.igbm-drop p{margin:0 auto 12px;max-width:620px;color:#475569;font-size:12.5px;font-weight:600;line-height:1.7}'+
  '.igbm-drop .bt{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}'+
  '.igbm-kp{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin-bottom:10px}'+
  '.igbm-kp button{all:unset;box-sizing:border-box;cursor:pointer;background:#fff;border:1px solid var(--ln);border-top:3px solid var(--a);border-radius:12px;padding:8px 11px;display:block}'+
  '.igbm-kp button.on{box-shadow:0 0 0 2px var(--a) inset;background:#fffdf6}'+
  '.igbm-kp i{display:block;font-style:normal;font-size:11.5px;font-weight:800;color:#64748b}.igbm-kp b{display:block;font-size:19px;font-weight:900;color:#0f2a52;margin-top:1px}'+
  '.igbm-kp s{display:block;text-decoration:none;font-size:11px;font-weight:700;color:#64748b;margin-top:1px;direction:rtl;white-space:normal;line-height:1.45}'+
  'html body .igbm-tabs button:not(#_) span{color:#0f2a52!important;background:#fff!important}html body .igbm-tabs button.on:not(#_) span,html body .igbm-tabs button.igmx-on:not(#_) span{background:#f0c14b!important}'+
  '.igbm-rc{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0;border:1px solid var(--ln);border-radius:12px;overflow:hidden;margin-bottom:10px;background:#fff}'+
  '.igbm-rc>div{padding:8px 11px;border-left:1px solid var(--ln)}.igbm-rc>div:last-child{border-left:0}'+
  '.igbm-rc i{display:block;font-style:normal;font-size:11px;font-weight:800;color:#64748b}.igbm-rc b{display:block;font-size:14.5px;font-weight:900;direction:ltr;text-align:right;color:#0f2a52}'+
  '.igbm-rc .sm{display:block;line-height:1.4;font-size:10.5px;color:#94a3b8;font-weight:700}'+
  '.igbm-rc .ok b{color:#15803d}.igbm-rc .bad b{color:#b42318}.igbm-rc .hd{background:#0f2a52}.igbm-rc .hd i{color:#cbd5e1}.igbm-rc .hd b{color:#f5c453}'+
  '.igbm-od{margin:-4px 0 10px;padding:8px 11px;border:1px solid #f5d27a;background:#fffbeb;border-radius:10px;font-size:12px;font-weight:800;color:#92400e;line-height:1.7}.igbm-od b{direction:ltr;unicode-bidi:isolate}'+
  '.igbm-rcx{margin:-4px 0 10px;font-size:11.5px;font-weight:700;color:#64748b;line-height:1.7}'+
  '.igbm-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;align-items:center}'+
  '.igbm-tabs button{height:32px;padding:0 12px;border-radius:999px;border:1px solid #d5dbe4;background:#fff;font:inherit;font-size:12.5px;font-weight:800;color:#334155;cursor:pointer;white-space:nowrap}'+
  '.igbm-tabs button.on{background:#0f2a52;border-color:#0f2a52;color:#fff}.igbm-tabs button span{display:inline-block;min-width:18px;padding:0 5px;margin-right:4px;border-radius:999px;background:#eef2f7;color:#0f2a52;font-size:11px}.igbm-tabs button.on span{background:#f0c14b}'+
  '.igbm-tw{overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--ln);border-radius:12px;background:#fff}'+
  '.igbm-t{width:100%;min-width:max-content;border-collapse:collapse;font-size:12.5px}'+
  '.igbm-t th{position:static;background:#f8f4ea;color:#3f3a2e;font-weight:900;padding:8px 7px;border-bottom:2px solid #e7d6a8;white-space:nowrap;text-align:center}'+
  '.igbm-t th.sd{background:#eef3fb;color:#0f2a52;border-bottom-color:#b9c9e6}'+
  '.igbm-t td{padding:6px 7px;border-bottom:1px solid #eef1f5;text-align:center;font-weight:700;white-space:nowrap;vertical-align:middle}'+
  '.igbm-t td.w{white-space:normal;min-width:190px;max-width:300px;text-align:right;line-height:1.5}.igbm-t td.nt{white-space:normal;min-width:220px;max-width:330px;text-align:right;font-size:11.5px;color:#475569;line-height:1.55}'+
  '.igbm-t td.n{direction:ltr;font-weight:800}.igbm-t td.in{color:#15803d}.igbm-t td.out{color:#b42318}.igbm-t td.mz{color:#c0c8d2}'+
  '.igbm-t td.sep{background:#f8fafc;border-left:1px solid #e3e8ef;border-right:1px solid #e3e8ef;padding:0 3px;color:#94a3b8}'+
  '.igbm-t tr.s-stmt td{background:#fffaf0}.igbm-t tr.s-app td{background:#fff5f5}.igbm-t tr.s-dup td{background:#faf5ff}'+
  '.igbm-t tr.s-stmt td.sep,.igbm-t tr.s-app td.sep{background:#f8fafc}'+
  '.igbm-t .ml{display:block}.igbm-t .ml+.ml{margin-top:3px;padding-top:3px;border-top:1px dotted #d5dbe4}'+
  '.igbm-t tfoot td{background:#0f2a52;color:#fff;font-weight:900;border-color:#0f2a52}.igbm-t tfoot td.in{color:#86efac}.igbm-t tfoot td.out{color:#fca5a5}'+
  '.igbm-st{display:inline-block;padding:2px 9px;border-radius:999px;font-size:11px;font-weight:900;white-space:nowrap}'+
  '.igbm-st.match{background:#dcfce7;color:#166534}.igbm-st.group{background:#ccfbf1;color:#115e59}.igbm-st.manual{background:#dbeafe;color:#1e40af}.igbm-st.stmt{background:#fef3c7;color:#92400e}.igbm-st.app{background:#fee2e2;color:#991b1b}.igbm-st.dup{background:#f3e8ff;color:#6b21a8}'+
  '.igbm-pill{display:inline-block;padding:0 6px;border-radius:6px;font-size:10.5px;font-weight:800;background:#eef2f7;color:#475569;margin-right:4px}.igbm-pill.w{background:#fff1d6;color:#8a5a00}'+
  '.igbm-empty{padding:26px;text-align:center;color:#64748b;font-weight:700}'+
  '.igbm-busy{padding:26px;text-align:center;color:#0f2a52;font-weight:800}'+
  '.igbm-err{padding:10px 14px;border-radius:10px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-weight:800;margin-bottom:10px}'+
  '.igbm-hint{font-size:11.5px;color:#64748b;font-weight:700;margin-top:6px;line-height:1.6}'+
  /* النوافذ */
  '.igbm-ov{position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:10050;display:flex;align-items:flex-start;justify-content:center;padding:4vh 12px;overflow:auto}'+
  '.igbm-md{background:#fff;border-radius:16px;width:min(980px,100%);box-shadow:0 24px 60px rgba(15,23,42,.35);overflow:hidden;direction:rtl}'+
  '.igbm-md.sm{width:min(760px,100%)}'+
  '.igbm-md .mh{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#0f2a52;border-bottom:3px solid #d4a017;padding:11px 16px;color:#f5c453;font-weight:900;font-size:16px}'+
  '.igbm-md .mh button{all:unset;cursor:pointer;color:#fff;font-size:20px;line-height:1;padding:2px 6px}'+
  '.igbm-md .mb{padding:12px 16px;max-height:72vh;overflow:auto}'+
  '.igbm-md .mf{display:flex;gap:8px;justify-content:flex-start;padding:10px 16px;border-top:1px solid var(--ln);background:#f8fafc;flex-wrap:wrap}'+
  '.igbm-mg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px 12px;margin-bottom:10px}'+
  '.igbm-pv{overflow:auto;border:1px solid var(--ln);border-radius:10px;max-height:300px}'+
  '.igbm-pv table{border-collapse:collapse;font-size:12px;min-width:max-content;width:100%}.igbm-pv th{background:#f1f5f9;padding:6px 8px;font-weight:900;white-space:nowrap;position:sticky;top:0}'+
  '.igbm-pv td{padding:5px 8px;border-top:1px solid #eef1f5;white-space:nowrap;font-weight:700;text-align:center}.igbm-pv td.w{white-space:normal;min-width:160px;max-width:260px;text-align:right}'+
  '.igbm-pv tr.hr td{background:#fff8e3;font-weight:900}.igbm-pv tr.sk td{color:#94a3b8}'+
  '.igbm-note{background:#f8fafc;border:1px solid #e3e8ef;border-radius:10px;padding:8px 11px;font-size:12px;font-weight:700;color:#475569;line-height:1.7;margin-bottom:10px}'+
  '.igbm-note b{color:#0f2a52}'+
  '.igbm-ta{width:100%;min-height:220px;border:1px solid #d5dbe4;border-radius:10px;padding:8px;font:12.5px/1.5 monospace;direction:ltr;box-sizing:border-box}'+
  '.igbm-lk{width:100%;border-collapse:collapse;font-size:12.5px}.igbm-lk th{background:#f1f5f9;padding:6px;font-weight:900;white-space:nowrap}.igbm-lk td{padding:6px;border-top:1px solid #eef1f5;text-align:center;font-weight:700;white-space:nowrap}.igbm-lk td.w{white-space:normal;text-align:right;min-width:150px}'+
  '.igbm-lk tr.on td{background:#fffaeb}.igbm-lk input{width:17px;height:17px}'+
  '.igbm-sum{display:flex;gap:14px;flex-wrap:wrap;font-weight:900;font-size:13px;margin-top:8px}.igbm-sum .ok{color:#15803d}.igbm-sum .bad{color:#b42318}'+
  '@media(max-width:760px){'+
  '.igbm-hd{padding:10px 12px;gap:8px}.igbm-hd .t{flex-basis:100%}.igbm-hd .ic{width:36px;height:36px;font-size:18px}.igbm-hd .h2{font-size:16.5px}.igbm-hd p{font-size:11px}'+
  '.igbm-hd .a{display:grid;grid-template-columns:repeat(3,1fr);width:100%;gap:6px}.igbm-hd .a button{padding:0 6px;font-size:12px}'+
  '.igbm-box{padding:9px 10px}.igbm-flt{grid-template-columns:1fr 1fr;gap:7px 8px}.igbm-flt .wide{grid-column:1/-1}'+
  '.igbm-file .nm{flex-basis:100%}.igbm-file{gap:6px}.igbm-file .bts{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;width:100%}.igbm-file .bts .igbm-b{padding:0 4px;font-size:12px}'+
  '.igbm-kp{grid-template-columns:1fr 1fr;gap:6px}.igbm-kp button:first-child{grid-column:1/-1}.igbm-kp b{font-size:17px}'+
  '.igbm-rc{grid-template-columns:1fr 1fr}.igbm-rc>div{border-bottom:1px solid var(--ln)}'+
  '.igbm-tabs{flex-wrap:nowrap;overflow-x:auto;padding-bottom:2px}.igbm-tabs button{height:30px;padding:0 10px;font-size:12px}'+
  '.igbm-mg{grid-template-columns:1fr 1fr}.igbm-md .mb{padding:10px 12px}.igbm-ov{padding:2vh 6px}'+
  '.igbm-drop{padding:18px 12px}.igbm-drop .bt{display:grid;grid-template-columns:1fr 1fr}'+
  '}'+
  '</style>';

  var TABS=[["all","الكل"],["match","مطابق"],["stmt","في الكشف بس"],["app","في البرنامج بس"],["dup","مكرر محتمل"]];
  function tabRows(){if(!S.res)return[];var P=S.res.R.pairs;
    if(S.tab==="match")return P.filter(function(p){return/^(match|group|manual)$/.test(p.status)});
    if(S.tab==="stmt"||S.tab==="app")return P.filter(function(p){return p.status===S.tab});
    if(S.tab==="dup")return S.res.R.dup;return P}
  function filtered(){var q=nrm(S.q);var rows=tabRows();if(!q)return rows;
    return rows.filter(function(p){var t=[];p.st.forEach(function(s){t.push(s.desc,s.ref,dmy(s.date),M(s.amt),s.amt)});p.ap.forEach(function(a){t.push(a.desc,a.party,appNo(a),a.ref,dmy(a.date),M(a.amount),a.amount)});t.push(p.note||"");return nrm(t.join(" ")).indexOf(q)>=0})}
  function stTxt(p){var s=p.status;return s==="match"?"مطابق":s==="group"?"مطابق مجمّع":s==="manual"?"مطابق يدوي":s==="stmt"?"في الكشف بس":s==="app"?"في البرنامج بس":"مكرر محتمل"}
  function noteTxt(p){if(p.note)return p.note;if(p.status==="match")return p.how==="ref"?"نفس المبلغ ورقم المرجع"+(p.d?" — فرق "+p.d+" يوم":""):p.d?"نفس المبلغ — فرق "+p.d+" يوم في التاريخ":"نفس المبلغ ونفس اليوم";
    if(p.status==="group")return p.st.length>1?"حركة واحدة في البرنامج = "+p.st.length+" سطور في الكشف":"سطر واحد في الكشف = "+p.ap.length+" حركات في البرنامج";
    if(p.status==="manual")return"ربط يدوي"+(Math.abs(sumS(p)-sumA(p))>=.01?" — فرق "+M(Math.abs(sumS(p)-sumA(p))):"");return""}
  function sumS(p){return p.st.reduce(function(t,s){return t+(s.inc?s.amt:-s.amt)},0)}
  function sumA(p){return p.ap.reduce(function(t,a){return t+(a.inc?a.amount:-a.amount)},0)}
  function ml(arr,f){return arr.length?arr.map(function(x){return'<span class="ml">'+f(x)+"</span>"}).join(""):'<span class="mz">—</span>'}

  function tableHtml(rows){
    var sIn=0,sOut=0,aIn=0,aOut=0;
    var body=rows.map(function(p,i){
      p.st.forEach(function(s){s.inc?sIn+=s.amt:sOut+=s.amt});p.ap.forEach(function(a){a.inc?aIn+=a.amount:aOut+=a.amount});
      var act="";
      if(p.status==="stmt")act='<button class="igbm-b s" onclick="igBkmLink(\'s\','+p.st[0].i+')">ربط</button>';
      else if(p.status==="app")act='<button class="igbm-b s" onclick="igBkmLink(\'a\',\''+esc(p.ap[0].id).replace(/'/g,"\\'")+'\')">ربط</button>';
      else if(p.status==="manual")act='<button class="igbm-b s r" onclick="igBkmUnlink(\''+esc(p.st[0].k).replace(/'/g,"\\'")+'\')">فك الربط</button>';
      var st='<span class="igbm-st '+p.status+'">'+stTxt(p)+"</span>"+(p.status==="dup"?'<span class="igbm-pill">'+p.grp+"</span>":"");
      var apNo=function(a){return esc(appNo(a))+(a.posted?"":'<span class="igbm-pill w">مش مترحّل</span>')};
      var apDesc=function(a){return esc([a.party,a.desc].filter(function(x,j,arr){return x&&arr.indexOf(x)===j}).join(" — ")||"—")};
      return'<tr class="s-'+p.status+'"><td>'+(i+1)+"</td><td>"+st+"</td>"+
        "<td>"+ml(p.st,function(s){return dmy(s.date)+(s.vdate?'<br><small style="color:#64748b">قيمة '+dmy(s.vdate)+"</small>":"")})+"</td>"+
        '<td class="w">'+ml(p.st,function(s){return esc(s.desc||"—")})+"</td>"+
        "<td>"+ml(p.st,function(s){return esc(s.ref||"—")})+"</td>"+
        '<td class="n in">'+ml(p.st,function(s){return s.inc?M(s.amt):'<span class="mz">—</span>'})+"</td>"+
        '<td class="n out">'+ml(p.st,function(s){return s.inc?'<span class="mz">—</span>':M(s.amt)})+"</td>"+
        '<td class="sep">⇄</td>'+
        "<td>"+ml(p.ap,function(a){return dmy(a.mdate&&a.mdate!==a.date?a.mdate:a.date)})+"</td>"+
        "<td>"+ml(p.ap,apNo)+"</td>"+
        '<td class="w">'+ml(p.ap,apDesc)+"</td>"+
        '<td class="n in">'+ml(p.ap,function(a){return a.inc?M(a.amount):'<span class="mz">—</span>'})+"</td>"+
        '<td class="n out">'+ml(p.ap,function(a){return a.inc?'<span class="mz">—</span>':M(a.amount)})+"</td>"+
        '<td class="nt">'+esc(noteTxt(p))+"</td><td>"+act+"</td></tr>"}).join("");
    var head='<thead><tr><th rowspan="2">م</th><th rowspan="2">الحالة</th><th colspan="5" class="sd">🏦 كشف البنك</th><th rowspan="2"></th><th colspan="5">💼 البرنامج</th><th rowspan="2">ملاحظة</th><th rowspan="2"></th></tr>'+
      '<tr><th class="sd">التاريخ</th><th class="sd">البيان</th><th class="sd">المرجع</th><th class="sd">إيداع</th><th class="sd">سحب</th><th>التاريخ</th><th>رقم الحركة</th><th>البيان</th><th>وارد</th><th>منصرف</th></tr></thead>';
    var foot='<tfoot><tr><td colspan="5">الإجمالي ('+rows.length+')</td><td class="n in">'+M(sIn)+'</td><td class="n out">'+M(sOut)+'</td><td></td><td colspan="3"></td><td class="n in">'+M(aIn)+'</td><td class="n out">'+M(aOut)+"</td><td colspan=\"2\"></td></tr></tfoot>";
    return'<div class="igbm-tw"><table class="igbm-t" data-igmx-off="1">'+head+"<tbody>"+(body||'<tr><td colspan="15" class="igbm-empty">مفيش سطور هنا</td></tr>')+"</tbody>"+foot+"</table></div>"}

  function kpis(){var T=S.res.T,R=S.res;
    var k=function(id,l,v,s,a){return'<button class="'+(S.tab===id?"on":"")+'" style="--a:'+a+'" onclick="igBkmShow(\''+id+'\')"><i>'+l+"</i><b>"+v+"</b><s>"+s+"</s></button>"};
    return'<div class="igbm-kp">'+
      k("all","سطور الكشف في الفترة",T.stN,"إيداع "+M(T.stIn)+" · سحب "+M(T.stOut),"#0f2a52")+
      k("match","مطابق",T.mN,M(T.mV)+(T.gN?" · منها "+T.gN+" مجمّع":""),"#16a34a")+
      k("stmt","في الكشف بس",T.sN,"إيداع "+M(T.sIn)+" · سحب "+M(T.sOut),"#d97706")+
      k("app","في البرنامج بس",T.aN,"وارد "+M(T.aIn)+" · منصرف "+M(T.aOut),"#dc2626")+
      k("dup","مكرر محتمل",T.dG?T.dG+" مجموعة":"0",T.dG?T.dN+" حركة في البرنامج أكتر من الكشف":"مفيش","#7c3aed")+"</div>"}
  function nat(v){return v>EPS?"مدين":v<-EPS?"دائن":""}
  function recon(){var R=S.res;
    var c=function(l,v,s,cls){return'<div class="'+(cls||"")+'"><i>'+l+"</i><b>"+v+"</b>"+(s?'<span class="sm">'+s+"</span>":"")+"</div>"};
    var appC=R.app.close,sc=R.sClose;
    var diff=R.diff;
    var h='<div class="igbm-rc">'+
      c("رصيد البنك في البرنامج آخر الفترة",M(Math.abs(appC))+(nat(appC)?" "+nat(appC):""),"زي «كشف حساب بنك» يوم "+dmy(R.to),"hd")+
      c("+ في الكشف بس (إيداع − سحب)",M(R.T.sIn-R.T.sOut),R.T.sN+" سطر")+
      c("− في البرنامج بس (وارد − منصرف)",M(R.T.aIn-R.T.aOut),R.T.aN+" حركة")+
      c("الرصيد المفروض في الكشف",M(R.expect),"")+
      "</div>";
    var h2='<div class="igbm-rc">'+
      c("رصيد أول الفترة في الكشف",sc==null?"—":M(R.sOpen),sc==null?"الكشف مفيهوش عمود رصيد":"محسوب من أول سطر")+
      c("رصيد أول الفترة في البرنامج",M(R.app.open),R.openDiff&&Math.abs(R.openDiff)>=.01?"يوم "+dmy(R.from)+" · مختلف عن الكشف بـ "+M(R.openDiff)+" (حركات قبل الفترة)":"يوم "+dmy(R.from))+
      c("رصيد آخر الفترة في الكشف",sc==null?"—":M(sc),sc==null?"":"آخر سطر في الفترة")+
      (diff==null?c("الفرق اللي مش متفسر","—","اربط عمود الرصيد عشان يتحسب"):c("الفرق اللي مش متفسر",M(diff),(Math.abs(diff)<.01?"مطابق بالكامل":"الكشف − الرصيد المفروض")+(R.openDiff&&Math.abs(R.openDiff)>=.01?" · بعد استبعاد فرق أول الفترة":""),Math.abs(diff)<.01?"ok":"bad"))+
      "</div>";
    var od=R.openDiff!=null&&Math.abs(R.openDiff)>=.01?'<div class="igbm-od">⚠️ رصيد أول الفترة في البرنامج مختلف عن الكشف بـ <b>'+M(R.openDiff)+"</b> — ده من حركات قبل "+dmy(R.from)+(S.from?" مش متطابقة. عشان تشوفها فضّي «من تاريخ».":" (أو رصيد افتتاحي) موجودة في مكان ومش في التاني.")+" الفرق ده متشال من «الفرق اللي مش متفسر».</div>":"";
    return h+h2+od}

  function fileBar(){
    if(!S.stmt)return"";
    var n=S.stmt.rows.length,a=S.stmt.rows[0],b=S.stmt.rows[n-1];
    var dmin=S.stmt.rows.reduce(function(m,r){return!m||r.date<m?r.date:m},""),dmax=S.stmt.rows.reduce(function(m,r){return r.date>m?r.date:m},"");
    return'<div class="igbm-file"><div class="nm">📄 <span class="x">'+esc(S.stmt.name||"كشف")+"</span><small>"+n+" سطر · من "+dmy(dmin)+" إلى "+dmy(dmax)+(S.stmt.skipped?" · اتشال "+S.stmt.skipped+" سطر (رصيد/إجمالي)":"")+"</small></div>"+
      '<div class="bts">'+(S.file?'<button class="igbm-b" onclick="igBkmMap()">🧩 ربط الأعمدة</button>':"")+'<button class="igbm-b y" onclick="igBkmPick()">📤 كشف تاني</button><button class="igbm-b r" onclick="igBkmClear()">✖ شيل الكشف</button></div></div>'}

  function view(){
    var B=banks();
    if(!S.bank&&B.length){var mx=B.find(function(b){return/مصر|misr/i.test(b.name||"")})||B[0];S.bank=String(mx.code);loadBank()}
    var opt=B.map(function(b){return'<option value="'+esc(b.code)+'"'+(String(b.code)===S.bank?" selected":"")+">"+esc(b.code+" — "+(b.name||""))+"</option>"}).join("");
    var tolO=[0,1,2,3,5,7,10,15].map(function(n){return'<option value="'+n+'"'+(+S.tol===n?" selected":"")+">"+(n===0?"نفس اليوم بس":n===1?"يوم واحد":n===2?"يومين":n+" أيام")+"</option>"}).join("");
    var has=!!(S.stmt&&S.stmt.rows.length);
    return CSS+'<div class="igbm" dir="rtl">'+
      '<div class="igbm-hd"><div class="t"><div class="ic">🧾</div><div><div class="h2">مطابقة كشف البنك</div><p>ارفع كشف البنك (Excel أو CSV) والبرنامج يقارنه بحركات البنك المسجلة — قراءة بس، مفيش أي تعديل في البيانات</p></div></div>'+
      '<div class="a"><button onclick="igBkmPick()">📤 رفع كشف</button><button onclick="igBkmOut(\'print\')"'+(S.res?"":" disabled")+'>🖨 طباعة / PDF</button><button class="g" onclick="igBkmOut(\'excel\')"'+(S.res?"":" disabled")+">📊 Excel</button></div></div>"+
      '<div class="igbm-box"><div class="igbm-flt">'+
        '<div class="fld wide"><label>البنك</label><select onchange="igBkmSet(\'bank\',this.value)">'+(opt||'<option value="">مفيش بنوك</option>')+"</select></div>"+
        '<div class="fld"><label>من تاريخ</label><input type="date" value="'+esc(S.from)+'" onchange="igBkmSet(\'from\',this.value)"></div>'+
        '<div class="fld"><label>إلى تاريخ</label><input type="date" value="'+esc(S.to)+'" onchange="igBkmSet(\'to\',this.value)"></div>'+
        '<div class="fld"><label>فرق الأيام المسموح</label><select onchange="igBkmSet(\'tol\',this.value)">'+tolO+"</select></div>"+
        '<div class="fld"><label>بحث</label><input type="search" placeholder="مبلغ، بيان، رقم..." value="'+esc(S.q)+'" oninput="igBkmSet(\'q\',this.value)"></div>'+
      "</div>"+(has?'<div class="igbm-hint">الفترة فاضية = كل تواريخ الكشف. المطابقة بالمبلغ والاتجاه (إيداع = وارد، سحب = منصرف) وأقرب تاريخ، وبرقم الشيك أو المرجع لو موجود.</div>':"")+fileBar()+"</div>"+
      '<input type="file" id="igbmFile" accept=".xlsx,.xls,.xlsm,.csv,.txt" style="display:none" onchange="igBkmFile(this)">'+
      '<div id="igbmBody">'+bodyHtml()+"</div></div>"}
  function bodyHtml(){
    if(S.err)return'<div class="igbm-err">'+esc(S.err)+"</div>"+(S.stmt?"":dropHtml());
    if(!S.stmt||!S.stmt.rows.length)return dropHtml();
    if(S.busy||!S.res)return'<div class="igbm-box igbm-busy">⏳ بجيب حركات البنك من البرنامج وبقارن...</div>';
    var R=S.res,cnt={all:R.R.pairs.length,match:R.T.mN?R.R.pairs.filter(function(p){return/^(match|group|manual)$/.test(p.status)}).length:0,stmt:R.T.sN,app:R.T.aN,dup:R.T.dN};
    var tabs='<div class="igbm-tabs">'+TABS.map(function(t){return'<button class="'+(S.tab===t[0]?"on":"")+'" onclick="igBkmTab(\''+t[0]+'\')">'+t[1]+"<span>"+cnt[t[0]]+"</span></button>"}).join("")+"</div>";
    var rows=filtered();
    return kpis()+recon()+'<div class="igbm-rcx">الرصيد المفروض = رصيد البرنامج + اللي في الكشف بس − اللي في البرنامج بس. لو الفرق مش صفر يبقى فيه حركة اتسجلت بمبلغ مختلف، أو رصيد أول الفترة مختلف بين البنك والبرنامج.'+(R.glAvail?"":" (حساب البنك مش مربوط بالأستاذ العام، فالرصيد من السندات بس)")+"</div>"+tabs+tableHtml(rows)}
  function dropHtml(){
    return'<div class="igbm-drop" id="igbmDrop"><div class="big">📄</div><h3>ارفع كشف البنك</h3>'+
      '<p>نزّل الكشف من موقع البنك Excel أو CSV وارفعه هنا، أو انسخ السطور من Excel والصقها. أول مرة هتربط الأعمدة (التاريخ، البيان، الإيداع، السحب، الرصيد) والبرنامج هيفتكرها للبنك ده. ملفات PDF مش بتتقري، حوّلها Excel الأول.</p>'+
      '<div class="bt"><button class="igbm-b p" onclick="igBkmPick()">📤 اختار ملف الكشف</button><button class="igbm-b" onclick="igBkmPaste()">📋 الصق من Excel</button></div></div>'}

  function paint(){if(currentPageSafe()!==PG)return;var b=document.getElementById("igbmBody");if(!b)return;
    /* اعادة رسم الشاشة كلها عشان الأزرار والملف */
    var c=document.getElementById("content");if(c&&c.querySelector(".igbm")){var y=window.scrollY,tw=c.querySelector(".igbm-tw"),sx=tw?tw.scrollLeft:0;c.innerHTML=view();render();window.scrollTo(0,y);var tw2=c.querySelector(".igbm-tw");if(tw2)tw2.scrollLeft=sx}}
  function paintBody(){var b=document.getElementById("igbmBody");if(!b)return;var tw=b.querySelector(".igbm-tw"),sx=tw?tw.scrollLeft:0;b.innerHTML=bodyHtml();var tw2=b.querySelector(".igbm-tw");if(tw2)tw2.scrollLeft=sx}
  function currentPageSafe(){try{return currentPage}catch(e){return""}}
  function render(){
    setTitle();
    var d=document.getElementById("igbmDrop");
    if(d&&!d.__b){d.__b=1;d.addEventListener("dragover",function(e){e.preventDefault();d.classList.add("ov")});d.addEventListener("dragleave",function(){d.classList.remove("ov")});
      d.addEventListener("drop",function(e){e.preventDefault();d.classList.remove("ov");var f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];if(f)readFile(f)})}
    if(S.stmt&&!S.res&&!S.busy&&!S.err)compute()}
  function setTitle(){try{var x=TT;try{x=snPageTitle(PG,TT)||TT}catch(e){}document.getElementById("pageTitle").textContent=x;document.getElementById("pageCrumb").textContent=CR}catch(e){}}

  function loadBank(){var o=lsGet(S.bank);S.map=o.map||null;S.file=null;S.res=null;S.err="";
    if(o.tol!=null)S.tol=o.tol;
    S.stmt=o.stmt&&o.stmt.rows&&o.stmt.rows.length?o.stmt:null;S.from="";S.to=""}

  window.igBkmSet=function(k,v){
    if(k==="bank"){S.bank=String(v);loadBank();paint();return}
    if(k==="q"){S.q=v;var b=document.getElementById("igbmBody");if(b&&S.res){var tw=b.querySelector(".igbm-tw");var rows=filtered();var tmp=document.createElement("div");tmp.innerHTML=tableHtml(rows);if(tw&&tw.parentNode)tw.parentNode.replaceChild(tmp.firstChild,tw)}return}
    if(k==="tol"){S.tol=+v;saveState()}
    if(k==="from"||k==="to")S[k]=v||"";
    S.res=null;paint()};
  window.igBkmTab=function(t){S.tab=t;paintBody()};window.igBkmShow=window.igBkmTab;
  window.igBkmPick=function(){var i=document.getElementById("igbmFile");if(!i)return;if(!S.bank)return toast2("اختار البنك الأول","err");i.value="";i.click()};
  window.igBkmFile=function(inp){var f=inp.files&&inp.files[0];if(f)readFile(f)};
  window.igBkmClear=function(){if(!confirm("تشيل الكشف ده من الشاشة؟ (ربط الأعمدة هيفضل محفوظ)"))return;S.stmt=null;S.file=null;S.res=null;S.err="";S.from="";S.to="";saveState();paint()};

  /* ---------- قراءة الملف ---------- */
  function ensureX(){if(window.XLSX)return Promise.resolve(window.XLSX);return new Promise(function(res,rej){var s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";s.onload=function(){window.XLSX?res(window.XLSX):rej(new Error("xlsx"))};s.onerror=function(){rej(new Error("مكتبة Excel ما اتحملتش، اتأكد من النت"))};document.head.appendChild(s)})}
  function readFile(f){
    if(f.size>15*1024*1024)return toast2("الملف أكبر من 15 ميجا","err");
    if(/\.pdf$/i.test(f.name))return toast2("ملفات PDF مش بتتقري، نزّل الكشف Excel من موقع البنك","err");
    toast2("بقرا الملف...","ok");
    var isCsv=/\.(csv|txt)$/i.test(f.name);
    ensureX().then(function(X){return f.arrayBuffer().then(function(buf){
      var wb;if(isCsv){var t=new TextDecoder("utf-8").decode(buf);if(/\uFFFD/.test(t)){try{t=new TextDecoder("windows-1256").decode(buf)}catch(e){}}wb=X.read(t,{type:"string",raw:true})}
      else wb=X.read(new Uint8Array(buf),{type:"array",cellDates:true});
      var sheets=wb.SheetNames.map(function(n){return{name:n,grid:X.utils.sheet_to_json(wb.Sheets[n],{header:1,defval:"",raw:true,blankrows:false})}}).filter(function(s){return s.grid.length});
      if(!sheets.length)throw new Error("الملف فاضي");
      gotGrid(f.name,sheets)})}).catch(function(e){console.error(e);toast2("مقدرتش أقرا الملف: "+(e&&e.message||e),"err")})}
  function gotGrid(name,sheets){
    var bi=0,bs=-1;sheets.forEach(function(s,i){var h=findHeader(s.grid);if(h.score>bs){bs=h.score;bi=i}});
    S.file={name:name,sheets:sheets,sheet:bi};
    var g=sheets[bi].grid,h=findHeader(g),sig=sigOf(g,h.row),saved=lsGet(S.bank).maps||{};
    var mp=saved[sig]&&h.row>=0?JSON.parse(JSON.stringify(saved[sig])):guessMap(g,h.row);mp.sig=sig;mp.sheet=bi;
    S.map=mp;openMap(!saved[sig])}

  /* ---------- نافذة ربط الأعمدة ---------- */
  function closeOv(){var o=document.getElementById("igbmOv");if(o)o.remove();document.removeEventListener("keydown",escKey)}
  function escKey(e){if(e.key==="Escape")closeOv()}
  function ov(html,cls){closeOv();var d=document.createElement("div");d.id="igbmOv";d.className="igbm-ov";d.innerHTML='<div class="igbm igbm-md '+(cls||"")+'" role="dialog">'+html+"</div>";d.addEventListener("mousedown",function(e){if(e.target===d)closeOv()});document.body.appendChild(d);document.addEventListener("keydown",escKey);return d}
  window.igBkmMap=function(){if(!S.file)return toast2("ارفع الملف تاني عشان تعدل ربط الأعمدة","err");openMap(false)};
  function openMap(fresh){
    var F=S.file,g=F.sheets[F.sheet].grid,mp=S.map;
    var ncol=g.slice(0,60).reduce(function(m,r){return Math.max(m,r.length)},0);
    var colOpt=function(k){var o='<option value="-1">— مش موجود —</option>';for(var i=0;i<ncol;i++)o+='<option value="'+i+'"'+(mp[k]===i?" selected":"")+">"+esc(colName(g,mp,i))+"</option>";return o};
    var sh=F.sheets.length>1?'<div class="fld"><label>الشيت</label><select onchange="igBkmMapSet(\'sheet\',this.value)">'+F.sheets.map(function(s,i){return'<option value="'+i+'"'+(i===F.sheet?" selected":"")+">"+esc(s.name)+"</option>"}).join("")+"</select></div>":"";
    var hrOpt='<option value="-1"'+(mp.hr<0?" selected":"")+">مفيش صف عناوين</option>";for(var i=0;i<Math.min(g.length,40);i++){var t=(g[i]||[]).filter(function(c){return String(c).trim()}).slice(0,4).join(" | ");hrOpt+='<option value="'+i+'"'+(mp.hr===i?" selected":"")+">صف "+(i+1)+(t?": "+esc(String(t).slice(0,50)):"")+"</option>"}
    var flds=FLD.map(function(f){var hide=(f[0]==="amt"||f[0]==="typ")&&(mp.cr>=0||mp.dr>=0)&&mp.amt<0;return'<div class="fld"'+(hide?' style="opacity:.55"':"")+"><label>"+f[1]+(f[2]?' <span style="color:#b42318">*</span>':"")+'</label><select onchange="igBkmMapSet(\''+f[0]+'\',this.value)">'+colOpt(f[0])+"</select></div>"}).join("");
    var single=mp.amt>=0&&mp.cr<0&&mp.dr<0;
    var sign=single&&mp.typ<0?'<div class="fld"><label>المبلغ الموجب معناه</label><select onchange="igBkmMapSet(\'sign\',this.value)"><option value="cr"'+(mp.sign!=="dr"?" selected":"")+'>إيداع (والسالب سحب)</option><option value="dr"'+(mp.sign==="dr"?" selected":"")+">سحب (والسالب إيداع)</option></select></div>":"";
    var fmt='<div class="fld"><label>شكل التاريخ في الملف</label><select onchange="igBkmMapSet(\'fmt\',this.value)"><option value="dmy"'+(mp.fmt!=="mdy"?" selected":"")+'>يوم/شهر/سنة</option><option value="mdy"'+(mp.fmt==="mdy"?" selected":"")+">شهر/يوم/سنة</option></select></div>";
    var P=parseStmt(g,mp);
    var okMap=mp.date>=0&&(mp.cr>=0||mp.dr>=0||mp.amt>=0);
    var prev=P.rows.slice(0,8).map(function(r){return"<tr><td>"+r.line+"</td><td>"+dmy(r.date)+'</td><td class="w">'+esc(r.desc||"—")+"</td><td>"+esc(r.ref||"—")+'</td><td style="color:#15803d">'+(r.inc?M(r.amt):"—")+'</td><td style="color:#b42318">'+(r.inc?"—":M(r.amt))+"</td><td>"+(r.bal==null?"—":M(r.bal))+"</td></tr>"}).join("");
    var tin=0,tout=0;P.rows.forEach(function(r){r.inc?tin+=r.amt:tout+=r.amt});
    var raw=g.slice(Math.max(0,mp.hr),Math.max(0,mp.hr)+6).map(function(r,j){return'<tr class="'+(j===0&&mp.hr>=0?"hr":"")+'">'+(function(){var s="";for(var i=0;i<Math.min(ncol,12);i++){var v=r[i];s+='<td class="'+(String(v).length>18?"w":"")+'">'+esc(v instanceof Date?ymdLocal(v).split("-").reverse().join("/"):v)+"</td>"}return s})()+"</tr>"}).join("");
    var rawHead="";for(var c=0;c<Math.min(ncol,12);c++)rawHead+="<th>"+colLetter(c)+"</th>";
    var html='<div class="mh"><span>🧩 ربط أعمدة الكشف — '+esc(F.name)+'</span><button onclick="igBkmMapClose()" aria-label="إغلاق">✕</button></div><div class="mb">'+
      '<div class="igbm-note">'+(fresh?"أول مرة بالشكل ده: ":"")+"اختار كل عمود بيمثل إيه. في كشف البنك <b>دائن = إيداع</b> (فلوس داخلة) و<b>مدين = سحب</b>. لو الكشف فيه عمود مبلغ واحد بالإشارة اختاره في «مبلغ واحد بالإشارة». الربط ده بيتحفظ للبنك ده ويتطبق لوحده المرة الجاية.</div>"+
      '<div class="igbm-mg">'+sh+'<div class="fld"><label>صف العناوين</label><select onchange="igBkmMapSet(\'hr\',this.value)">'+hrOpt+"</select></div>"+fmt+sign+"</div>"+
      '<div class="igbm-mg">'+flds+"</div>"+
      '<div style="font-weight:900;color:#0f2a52;margin:4px 0 6px">أول سطور الملف زي ما هي</div><div class="igbm-pv" style="max-height:170px"><table><thead><tr>'+rawHead+"</tr></thead><tbody>"+raw+"</tbody></table></div>"+
      '<div style="font-weight:900;color:#0f2a52;margin:10px 0 6px">البرنامج فهم الكشف كده'+(okMap?" — "+P.rows.length+" سطر · إيداع "+M(tin)+" · سحب "+M(tout)+(P.skipped?" · اتشال "+P.skipped+" سطر":""):"")+"</div>"+
      (okMap&&P.rows.length?'<div class="igbm-pv"><table><thead><tr><th>سطر</th><th>التاريخ</th><th>البيان</th><th>المرجع</th><th>إيداع</th><th>سحب</th><th>الرصيد</th></tr></thead><tbody>'+prev+"</tbody></table></div>":'<div class="igbm-err" style="margin:0">'+(okMap?"مفيش ولا سطر اتقرى: اتأكد من صف العناوين وعمود التاريخ وشكل التاريخ":"لازم تختار عمود التاريخ وعمود الإيداع أو السحب أو المبلغ")+"</div>")+
      '</div><div class="mf"><button class="igbm-b p" onclick="igBkmMapOk()"'+(okMap&&P.rows.length?"":" disabled")+'>✔ طبّق وقارن</button><button class="igbm-b" onclick="igBkmMapClose()">إلغاء</button></div>';
    var o=document.getElementById("igbmOv");
    if(o&&o.__map){var md=o.querySelector(".igbm-md"),mb=md.querySelector(".mb"),st=mb?mb.scrollTop:0;md.innerHTML=html;var mb2=md.querySelector(".mb");if(mb2)mb2.scrollTop=st}
    else{o=ov(html,"");o.__map=1}}
  window.igBkmMapSet=function(k,v){var mp=S.map,F=S.file;
    if(k==="sheet"){F.sheet=+v;var g=F.sheets[F.sheet].grid,h=findHeader(g);var m2=guessMap(g,h.row);m2.sig=sigOf(g,h.row);m2.sheet=F.sheet;S.map=m2}
    else if(k==="hr"){var g2=F.sheets[F.sheet].grid;var m3=guessMap(g2,+v);m3.hr=+v;m3.sig=sigOf(g2,+v);m3.sheet=F.sheet;S.map=m3}
    else if(k==="fmt"||k==="sign")mp[k]=v;
    else{v=+v;if(v>=0)FLD.forEach(function(f){if(f[0]!==k&&mp[f[0]]===v)mp[f[0]]=-1});mp[k]=v;if((k==="cr"||k==="dr")&&v>=0){mp.amt=-1}if(k==="amt"&&v>=0){mp.cr=-1;mp.dr=-1}}
    openMap(false)};
  window.igBkmMapClose=function(){closeOv()};
  window.igBkmMapOk=function(){var F=S.file,g=F.sheets[F.sheet].grid,P=parseStmt(g,S.map);if(!P.rows.length)return;
    S.stmt={name:F.name+(F.sheets.length>1?" — "+F.sheets[F.sheet].name:""),rows:P.rows,open:P.open,firstBal:P.firstBal,skipped:P.skipped,at:Date.now()};
    S.from="";S.to="";S.res=null;S.err="";S.tab="all";saveState();closeOv();paint();toast2("اتقرى "+P.rows.length+" سطر من الكشف","ok")};

  /* ---------- لصق من Excel ---------- */
  window.igBkmPaste=function(){if(!S.bank)return toast2("اختار البنك الأول","err");
    ov('<div class="mh"><span>📋 الصق سطور الكشف</span><button onclick="igBkmMapClose()">✕</button></div><div class="mb"><div class="igbm-note">حدد سطور الكشف في Excel (ومعاها صف العناوين لو موجود) واعمل نسخ، وبعدين الصقها هنا.</div><textarea id="igbmTa" class="igbm-ta" placeholder="Ctrl+V"></textarea></div><div class="mf"><button class="igbm-b p" onclick="igBkmPasteOk()">التالي: ربط الأعمدة</button><button class="igbm-b" onclick="igBkmMapClose()">إلغاء</button></div>',"sm");
    setTimeout(function(){var t=document.getElementById("igbmTa");if(t)t.focus()},50)};
  window.igBkmPasteOk=function(){var t=(document.getElementById("igbmTa")||{}).value||"";
    var lines=t.replace(/\r/g,"").split("\n").filter(function(l){return l.trim()});if(!lines.length)return toast2("مفيش حاجة اتلصقت","err");
    var sep=lines[0].indexOf("\t")>=0?"\t":(lines[0].indexOf(";")>=0&&lines[0].indexOf(",")<0?";":lines[0].indexOf("\t")<0&&lines[0].split(",").length>2?",":"\t");
    var grid=lines.map(function(l){return l.split(sep).map(function(c){return c.replace(/^"|"$/g,"").trim()})});
    closeOv();gotGrid("لصق من Excel",[{name:"لصق",grid:grid}])};

  /* ---------- الربط اليدوي ---------- */
  var LK=null;
  window.igBkmLink=function(side,id){if(!S.res)return;var R=S.res.R;
    var free=R.pairs.filter(function(p){return p.status===(side==="s"?"app":"stmt")});
    var me=side==="s"?R.st.find(function(s){return s.i===+id}):null,ma=side==="a"?(R.pairs.find(function(p){return p.status==="app"&&p.ap[0].id===id})||{ap:[]}).ap[0]:null;
    if(!me&&!ma)return;
    var inc=me?me.inc:ma.inc,amt=me?me.amt:ma.amount,date=me?me.date:ma.date;
    var list=free.map(function(p){return side==="s"?p.ap[0]:p.st[0]}).filter(function(x){return(side==="s"?x.inc:x.inc)===inc});
    list.sort(function(x,y){var ax=side==="s"?x.amount:x.amt,ay=side==="s"?y.amount:y.amt;var dx=Math.abs(ax-amt),dy=Math.abs(ay-amt);if(Math.abs(dx-dy)>=.01)return dx-dy;return Math.abs(dayN(x.date)-dayN(date))-Math.abs(dayN(y.date)-dayN(date))});
    LK={side:side,me:me,ma:ma,list:list.slice(0,60),pick:{},amt:amt};
    drawLink()};
  function drawLink(){var L=LK,side=L.side;
    var who=side==="s"?"سطر الكشف":"حركة البرنامج";
    var tgt=side==="s"?(L.me.inc?"إيداع ":"سحب ")+M(L.me.amt)+" — "+dmy(L.me.date)+" — "+(L.me.desc||""):(L.ma.inc?"وارد ":"منصرف ")+M(L.ma.amount)+" — "+dmy(L.ma.date)+" — "+appNo(L.ma)+" "+(L.ma.party||L.ma.desc||"");
    var rows=L.list.map(function(x,i){var on=!!L.pick[i];var a=side==="s"?x.amount:x.amt;
      return'<tr class="'+(on?"on":"")+'" onclick="igBkmPickL('+i+')" style="cursor:pointer"><td><input type="checkbox"'+(on?" checked":"")+' tabindex="-1"></td><td>'+dmy(x.date)+'</td><td style="direction:ltr;font-weight:900">'+M(a)+"</td>"+(side==="s"?"<td>"+esc(appNo(x))+'</td><td class="w">'+esc([x.party,x.desc].filter(Boolean).join(" — "))+"</td>":'<td class="w">'+esc(x.desc||"—")+"</td><td>"+esc(x.ref||"—")+"</td>")+"<td>"+(Math.abs(a-L.amt)<.01?'<span class="igbm-st match">نفس المبلغ</span>':"")+"</td></tr>"}).join("");
    var sel=0;Object.keys(L.pick).forEach(function(i){var x=L.list[i];sel+=side==="s"?x.amount:x.amt});
    var diff=Math.round((sel-L.amt)*100)/100,n=Object.keys(L.pick).length;
    var html='<div class="mh"><span>🔗 ربط يدوي</span><button onclick="igBkmMapClose()">✕</button></div><div class="mb">'+
      '<div class="igbm-note"><b>'+who+":</b> "+esc(tgt)+"<br>اختار "+(side==="s"?"حركة أو أكتر من البرنامج":"سطر أو أكتر من الكشف")+" (نفس الاتجاه، ومش مربوطة). الربط بيتحفظ للبنك ده (يبان على أي جهاز) ومش بيغير أي حركة ولا قيد.</div>"+
      (rows?'<div class="igbm-pv" style="max-height:46vh"><table class="igbm-lk"><thead><tr><th></th><th>التاريخ</th><th>المبلغ</th>'+(side==="s"?"<th>رقم الحركة</th><th>البيان</th>":"<th>البيان</th><th>المرجع</th>")+"<th></th></tr></thead><tbody>"+rows+"</tbody></table></div>":'<div class="igbm-empty">مفيش '+(side==="s"?"حركات في البرنامج":"سطور في الكشف")+" من نفس الاتجاه مش مربوطة</div>")+
      '<div class="igbm-sum"><span>المختار: '+n+" · "+M(sel)+"</span><span>المطلوب: "+M(L.amt)+'</span><span class="'+(n&&Math.abs(diff)<.01?"ok":"bad")+'">'+(n?Math.abs(diff)<.01?"المبلغ مظبوط":"الفرق: "+M(diff):"")+"</span></div>"+
      '</div><div class="mf"><button class="igbm-b p" onclick="igBkmLinkOk()"'+(n?"":" disabled")+'>🔗 اربط</button><button class="igbm-b" onclick="igBkmMapClose()">إلغاء</button></div>';
    var o=document.getElementById("igbmOv");if(o&&o.__lk){var mb=o.querySelector(".mb"),st=mb?mb.scrollTop:0,pv=o.querySelector(".igbm-pv"),ps=pv?pv.scrollTop:0;o.querySelector(".igbm-md").innerHTML=html;var pv2=o.querySelector(".igbm-pv");if(pv2)pv2.scrollTop=ps}else{o=ov(html,"sm");o.__lk=1}}
  window.igBkmPickL=function(i){if(LK.pick[i])delete LK.pick[i];else LK.pick[i]=1;drawLink()};
  window.igBkmLinkOk=function(){var L=LK;if(!L)return;var ks=Object.keys(L.pick).map(function(i){return L.list[i]});if(!ks.length)return;
    var sel=ks.reduce(function(t,x){return t+(L.side==="s"?x.amount:x.amt)},0);
    if(Math.abs(sel-L.amt)>=.01&&!confirm("المبلغين مش متساويين (فرق "+M(sel-L.amt)+"). تربطهم برضه؟"))return;
    var s=L.side==="s"?[L.me.k]:ks.map(function(x){return x.k}),a=L.side==="s"?ks.map(function(x){return x.id}):[L.ma.id];
    var sAmt=L.side==="s"?L.amt:sel,aAmt=L.side==="s"?sel:L.amt;
    if(L.busy)return;L.busy=true;
    saveLink(s,a.map(String),Math.round(sAmt*100)/100,Math.round(aAmt*100)/100).then(function(){closeOv();S.res=null;paint();toast2("اتربطوا","ok")},function(e){L.busy=false;toast2("الربط متحفظش: "+(e&&e.message||e),"err")})};
  window.igBkmUnlink=function(k){dropLink(k).then(function(){S.res=null;paint();toast2("اتفك الربط","ok")},function(e){toast2("فك الربط متحفظش: "+(e&&e.message||e),"err")})};

  /* ---------- طباعة / PDF / Excel ---------- */
  function logoSrc(){try{if(typeof window.coLogoCur==="function"){var a=window.coLogoCur();if(a)return a}}catch(e){}try{if(typeof glAcLogoSrc==="function"){var b=glAcLogoSrc();if(b)return b}}catch(e){}try{var im=document.querySelector("aside .brand img");if(im&&im.src)return im.src}catch(e){}return""}
  function coName(){try{return glCurrentCompanyName()||""}catch(e){return""}}
  var FONT=null;function fontCss(){if(FONT)return FONT;var out=[];try{Array.prototype.forEach.call(document.styleSheets,function(sh){var rs;try{rs=sh.cssRules}catch(e){return}if(!rs)return;Array.prototype.forEach.call(rs,function(r){if(r.type===5&&/CairoEmb/.test(r.cssText.slice(0,160)))out.push(r.cssText)})})}catch(e){}FONT=out.join("\n");return FONT}
  function tabName(){var t=TABS.find(function(x){return x[0]===S.tab});return t?t[1]:"الكل"}
  function chips(){var R=S.res;var c=["البنك: "+R.item.code+" — "+(R.item.name||""),"الفترة: من "+dmy(R.from)+" إلى "+dmy(R.to),"ملف الكشف: "+(S.stmt.name||""),"فرق الأيام المسموح: "+R.tol,"المعروض: "+tabName()];if(S.q)c.push("بحث: "+S.q);return c}
  function flatRows(rows){var out=[];rows.forEach(function(p,i){var n=Math.max(p.st.length,p.ap.length,1);for(var j=0;j<n;j++){var s=p.st[j],a=p.ap[j];out.push({m:j?"":String(i+1),st:j?"":stTxt(p)+(p.status==="dup"?" "+p.grp:""),sd:s?dmy(s.date):"",sdesc:s?s.desc:"",sref:s?s.ref:"",sin:s&&s.inc?s.amt:null,sout:s&&!s.inc?s.amt:null,
      ad:a?dmy(a.mdate&&a.mdate!==a.date?a.mdate:a.date):"",ano:a?appNo(a)+(a.posted?"":" (مش مترحّل)"):"",adesc:a?[a.party,a.desc].filter(function(x,k,arr){return x&&arr.indexOf(x)===k}).join(" — "):"",ain:a&&a.inc?a.amount:null,aout:a&&!a.inc?a.amount:null,note:j?"":noteTxt(p),cls:p.status})}});return out}
  function printDoc(rows,flat){
    var R=S.res,T=R.T,lg=logoSrc(),cn=coName(),now=new Date(),pd=dmy(ymdLocal(now))+" "+String(now.getHours()).padStart(2,"0")+":"+String(now.getMinutes()).padStart(2,"0");
    var F=flatRows(rows),nm=function(v){return v==null?'<span class="mz">—</span>':M(v)};
    var tin=0,tout=0,ain=0,aout=0;F.forEach(function(r){tin+=r.sin||0;tout+=r.sout||0;ain+=r.ain||0;aout+=r.aout||0});
    if(flat){
      var css0=fontCss()+"\nbody{font-family:CairoEmb,Cairo,Tahoma,Arial;direction:rtl;margin:0;padding:10px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #cbd5e1;padding:3px;font-size:11px}td.g{color:#15803d}td.r{color:#b91c1c}tfoot td{font-weight:900;background:#eef2f7}.kpis{display:flex;gap:6px}.kpi{padding:4px 8px;background:#fff}";
      var kp=function(l,v,c){return'<div class="kpi" style="border-right:3px solid '+c+'"><span class="lbl">'+esc(l)+'</span><span class="val">'+esc(v)+"</span></div>"};
      var kps='<div class="kpis">'+kp("سطور الكشف",String(T.stN),"#0f2a52")+kp("مطابق",T.mN+" · "+M(T.mV),"#16a34a")+kp("في الكشف بس",T.sN+" · "+M(T.sIn+T.sOut),"#d97706")+kp("في البرنامج بس",T.aN+" · "+M(T.aIn+T.aOut),"#dc2626")+kp("رصيد البرنامج آخر الفترة",M(Math.abs(R.app.close))+(nat(R.app.close)?" "+nat(R.app.close):""),"#0f2a52")+kp("رصيد آخر الفترة في الكشف",R.sClose==null?"—":M(R.sClose),"#0f2a52")+kp("الفرق اللي مش متفسر",(R.diff==null?"—":M(R.diff))+(R.openDiff&&Math.abs(R.openDiff)>=.01?" (فرق أول الفترة "+M(R.openDiff)+")":""),"#7c3aed")+"</div>";
      var tb='<table><thead><tr><th>م</th><th>الحالة</th><th>تاريخ الكشف</th><th data-pdf-al="r">بيان الكشف</th><th>المرجع</th><th>إيداع</th><th>سحب</th><th>تاريخ البرنامج</th><th>رقم الحركة</th><th data-pdf-al="r">البيان في البرنامج</th><th>وارد</th><th>منصرف</th><th data-pdf-al="r">ملاحظة</th></tr></thead><tbody>'+
        F.map(function(r){return"<tr><td>"+r.m+"</td><td>"+esc(r.st)+"</td><td>"+r.sd+"</td><td>"+esc(r.sdesc)+"</td><td>"+esc(r.sref)+'</td><td class="g">'+(r.sin==null?"":M(r.sin))+'</td><td class="r">'+(r.sout==null?"":M(r.sout))+"</td><td>"+r.ad+"</td><td>"+esc(r.ano)+"</td><td>"+esc(r.adesc)+'</td><td class="g">'+(r.ain==null?"":M(r.ain))+'</td><td class="r">'+(r.aout==null?"":M(r.aout))+"</td><td>"+esc(r.note)+"</td></tr>"}).join("")+
        '</tbody><tfoot><tr><td colspan="5">الإجمالي ('+rows.length+')</td><td class="g">'+M(tin)+'</td><td class="r">'+M(tout)+'</td><td colspan="3"></td><td class="g">'+M(ain)+'</td><td class="r">'+M(aout)+"</td><td></td></tr></tfoot></table>";
      return'<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>مطابقة كشف البنك</title><style>'+css0+"</style></head>"+
        '<body data-cell-wrap="1" data-report-title="مطابقة كشف البنك — '+esc(R.item.name||"")+'" data-report-info="'+esc(chips().join("  |  "))+'" data-signs="المحاسب|المدير المالي|المدير العام" data-report-currency="'+esc((state.settings&&state.settings.currency)||"ج.م")+'"><div data-share-page="1">'+kps+tb+"</div></body></html>"}
    var css=fontCss()+"\n"+
    "@page{size:A4 landscape;margin:8mm 7mm 10mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}"+
    "body{margin:0;font-family:CairoEmb,Cairo,'Readex Pro',Tahoma,Arial,sans-serif;color:#0f172a;background:#eef1f5;direction:rtl}"+
    ".pg{background:#fff;max-width:297mm;margin:12px auto;padding:8mm 7mm;box-shadow:0 2px 14px rgba(15,42,82,.12)}"+
    ".hd{display:flex;align-items:center;justify-content:space-between;gap:12px;background:#0f2a52;border-bottom:3px solid #d4a017;border-radius:10px;padding:9px 14px;color:#fff}"+
    ".hd .r{display:flex;align-items:center;gap:12px}.lg{width:16mm;height:16mm;border-radius:50%;background:#fff;border:2px solid #d4a017;display:flex;align-items:center;justify-content:center;overflow:hidden;flex:none}.lg img{max-width:86%;max-height:86%;object-fit:contain}"+
    ".hd h1{margin:0;color:#f5c453;font-size:18px;font-weight:900}.hd .en{color:#cbd5e1;font-size:9px;letter-spacing:2.4px;font-weight:700;margin-top:2px}"+
    ".hd .l{text-align:left;font-size:10px;color:#cbd5e1;line-height:1.6}.hd .l b{display:block;color:#f5c453;font-size:12.5px;font-weight:900}"+
    ".ch{display:flex;flex-wrap:wrap;gap:5px;justify-content:center;margin:7px 0}.ch span{background:#fff8e1;border:1px solid #f1d48a;color:#7a5800;border-radius:999px;padding:2px 10px;font-size:9.5px;font-weight:800}"+
    ".kp{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:5px 0 6px}.kp div{border:1px solid #e3e8ef;border-top:3px solid var(--a);border-radius:8px;padding:5px 8px}"+
    ".kp i{display:block;font-style:normal;font-size:9px;font-weight:800;color:#64748b}.kp b{display:block;font-size:13px;font-weight:900;margin-top:1px}.kp s{display:block;text-decoration:none;font-size:8.5px;color:#64748b;font-weight:700}"+
    ".rc{display:grid;grid-template-columns:repeat(4,1fr);border:1px solid #e3e8ef;border-radius:8px;overflow:hidden;margin-bottom:7px}.rc div{padding:4px 8px;border-left:1px solid #e3e8ef}.rc div:last-child{border-left:0}.rc i{display:block;font-style:normal;font-size:8.5px;font-weight:800;color:#64748b}.rc b{display:block;font-size:11.5px;font-weight:900;direction:ltr;text-align:right}.rc .hdc{background:#0f2a52}.rc .hdc i{color:#cbd5e1}.rc .hdc b{color:#f5c453}.rc .ok b{color:#15803d}.rc .bad b{color:#b42318}"+
    "table{width:100%;border-collapse:collapse;font-size:8.6px}thead{display:table-header-group}tfoot{display:table-row-group}tr{page-break-inside:avoid;break-inside:avoid}"+
    "th{background:#0f2a52;color:#fff;font-weight:900;padding:5px 3px;border:1px solid #0f2a52}th.sd{background:#1e3a8a;border-color:#1e3a8a}"+
    "td{border:1px solid #e3e8ef;padding:3px 4px;text-align:center;font-weight:700}td.n{direction:ltr;font-weight:800;white-space:nowrap}td.w{text-align:right}td.nt{text-align:right;color:#475569;font-size:8px}td.in{color:#15803d}td.out{color:#b91c1c}.mz{color:#c0c8d2}"+
    "tr.stmt td{background:#fffaf0}tr.app td{background:#fff5f5}tr.dup td{background:#faf5ff}td.d{white-space:nowrap}"+
    ".pl{display:inline-block;padding:0 6px;border-radius:999px;font-size:8px;font-weight:900;white-space:nowrap}.pl.match{background:#dcfce7;color:#166534}.pl.group{background:#ccfbf1;color:#115e59}.pl.manual{background:#dbeafe;color:#1e40af}.pl.stmt{background:#fef3c7;color:#92400e}.pl.app{background:#fee2e2;color:#991b1b}.pl.dup{background:#f3e8ff;color:#6b21a8}"+
    "tfoot td{background:#0f2a52!important;color:#fff;font-weight:900;border-color:#0f2a52}tfoot td.in{color:#86efac}tfoot td.out{color:#fca5a5}"+
    ".nt2{margin-top:7px;font-size:8.5px;color:#64748b;line-height:1.6;font-weight:600}"+
    ".sg{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:16px;text-align:center;font-size:10px;font-weight:800;color:#334155}.sg div{border-top:1px solid #94a3b8;padding-top:5px}"+
    ".ft{margin-top:10px;display:flex;justify-content:space-between;font-size:8.5px;color:#94a3b8;border-top:1px dashed #e3e8ef;padding-top:5px}"+
    "@media print{body{background:#fff}.pg{margin:0;max-width:none;padding:0;box-shadow:none}}";
    var kp2=function(l,v,s,a){return'<div style="--a:'+a+'"><i>'+esc(l)+"</i><b>"+esc(v)+"</b><s>"+esc(s)+"</s></div>"};
    var rcx=function(l,v,cls){return'<div class="'+(cls||"")+'"><i>'+esc(l)+"</i><b>"+esc(v)+"</b></div>"};
    var body=F.map(function(r){return'<tr class="'+r.cls+'"><td>'+r.m+"</td><td>"+(r.st?'<span class="pl '+r.cls+'">'+esc(r.st)+"</span>":"")+'</td><td class="d">'+r.sd+'</td><td class="w">'+esc(r.sdesc)+"</td><td>"+esc(r.sref)+'</td><td class="n in">'+(r.sin==null?(r.sd?'<span class="mz">—</span>':""):M(r.sin))+'</td><td class="n out">'+(r.sout==null?(r.sd?'<span class="mz">—</span>':""):M(r.sout))+'</td><td class="d">'+r.ad+"</td><td>"+esc(r.ano)+'</td><td class="w">'+esc(r.adesc)+'</td><td class="n in">'+(r.ain==null?(r.ad?'<span class="mz">—</span>':""):M(r.ain))+'</td><td class="n out">'+(r.aout==null?(r.ad?'<span class="mz">—</span>':""):M(r.aout))+'</td><td class="nt">'+esc(r.note)+"</td></tr>"}).join("");
    var tb='<table><colgroup><col style="width:3%"><col style="width:7%"><col style="width:6%"><col style="width:15%"><col style="width:6%"><col style="width:7%"><col style="width:7%"><col style="width:6%"><col style="width:6%"><col style="width:13%"><col style="width:7%"><col style="width:7%"><col style="width:10%"></colgroup><thead><tr><th rowspan="2">م</th><th rowspan="2">الحالة</th><th class="sd" colspan="5">كشف البنك</th><th colspan="5">البرنامج</th><th rowspan="2">ملاحظة</th></tr><tr><th class="sd">التاريخ</th><th class="sd">البيان</th><th class="sd">المرجع</th><th class="sd">إيداع</th><th class="sd">سحب</th><th>التاريخ</th><th>رقم الحركة</th><th>البيان</th><th>وارد</th><th>منصرف</th></tr></thead><tbody>'+(body||'<tr><td colspan="13">مفيش سطور</td></tr>')+
      '</tbody><tfoot><tr><td colspan="5">الإجمالي ('+rows.length+')</td><td class="n in">'+M(tin)+'</td><td class="n out">'+M(tout)+'</td><td colspan="3"></td><td class="n in">'+M(ain)+'</td><td class="n out">'+M(aout)+"</td><td></td></tr></tfoot></table>";
    return'<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>مطابقة كشف البنك</title><style>'+css+'</style></head><body><div class="pg">'+
      '<div class="hd"><div class="r">'+(lg?'<div class="lg"><img src="'+esc(lg)+'" alt=""></div>':"")+'<div><h1>مطابقة كشف البنك — '+esc(R.item.name||"")+'</h1><div class="en">BANK STATEMENT RECONCILIATION</div></div></div><div class="l"><b>'+esc(cn)+"</b>تاريخ الطباعة: "+esc(pd)+"</div></div>"+
      '<div class="ch">'+chips().map(function(c){return"<span>"+esc(c)+"</span>"}).join("")+"</div>"+
      '<div class="kp">'+kp2("سطور الكشف في الفترة",String(T.stN),"إيداع "+M(T.stIn)+" · سحب "+M(T.stOut),"#0f2a52")+kp2("مطابق",String(T.mN),M(T.mV),"#16a34a")+kp2("في الكشف بس",String(T.sN),"إيداع "+M(T.sIn)+" · سحب "+M(T.sOut),"#d97706")+kp2("في البرنامج بس",String(T.aN),"وارد "+M(T.aIn)+" · منصرف "+M(T.aOut),"#dc2626")+kp2("مكرر محتمل",T.dG+" مجموعة",T.dN+" حركة","#7c3aed")+"</div>"+
      '<div class="rc">'+rcx("رصيد البرنامج آخر الفترة",M(Math.abs(R.app.close))+(nat(R.app.close)?" "+nat(R.app.close):""),"hdc")+rcx("+ في الكشف بس (إيداع − سحب)",M(T.sIn-T.sOut))+rcx("− في البرنامج بس (وارد − منصرف)",M(T.aIn-T.aOut))+rcx("الرصيد المفروض في الكشف",M(R.expect))+"</div>"+
      '<div class="rc">'+rcx("رصيد أول الفترة في الكشف",R.sOpen==null?"—":M(R.sOpen))+rcx("رصيد أول الفترة في البرنامج",M(R.app.open)+(R.openDiff&&Math.abs(R.openDiff)>=.01?" (فرق عن الكشف "+M(R.openDiff)+")":""))+rcx("رصيد آخر الفترة في الكشف",R.sClose==null?"—":M(R.sClose))+rcx("الفرق اللي مش متفسر",R.diff==null?"—":M(R.diff),R.diff==null?"":Math.abs(R.diff)<.01?"ok":"bad")+"</div>"+
      tb+'<div class="nt2">المطابقة بالمبلغ والاتجاه (إيداع = وارد، سحب = منصرف) وأقرب تاريخ في حدود '+R.tol+" يوم، وبرقم الشيك أو المرجع لو موجود. حركات البرنامج هي نفس «كشف حساب بنك» (السندات + قيود الأستاذ العام المش مربوطة بسند). الرصيد المفروض = رصيد البرنامج + اللي في الكشف بس − اللي في البرنامج بس.</div>"+
      '<div class="sg"><div>المحاسب</div><div>المدير المالي</div><div>المدير العام</div></div>'+
      '<div class="ft"><span>'+esc(cn)+"</span><span>مطابقة كشف البنك — "+esc(R.item.name||"")+" — من "+dmy(R.from)+" إلى "+dmy(R.to)+"</span></div></div></body></html>"}
  function xlsDoc(rows){var R=S.res,F=flatRows(rows),n2=function(v){return v==null?"":Math.round(v*100)/100};
    var head="<tr><th>م</th><th>الحالة</th><th>تاريخ الكشف</th><th>بيان الكشف</th><th>مرجع الكشف</th><th>إيداع (كشف)</th><th>سحب (كشف)</th><th>تاريخ البرنامج</th><th>رقم الحركة</th><th>البيان في البرنامج</th><th>وارد (برنامج)</th><th>منصرف (برنامج)</th><th>ملاحظة</th></tr>";
    var body=F.map(function(r){return"<tr><td>"+r.m+"</td><td>"+esc(r.st)+"</td><td>"+r.sd+"</td><td>"+esc(r.sdesc)+"</td><td>"+esc(r.sref)+"</td><td>"+n2(r.sin)+"</td><td>"+n2(r.sout)+"</td><td>"+r.ad+"</td><td>"+esc(r.ano)+"</td><td>"+esc(r.adesc)+"</td><td>"+n2(r.ain)+"</td><td>"+n2(r.aout)+"</td><td>"+esc(r.note)+"</td></tr>"}).join("");
    var T=R.T,sum="<tr><td></td><td>رصيد البرنامج آخر الفترة</td><td>"+n2(R.app.close)+"</td><td>في الكشف بس (إيداع − سحب)</td><td>"+n2(T.sIn-T.sOut)+"</td><td>في البرنامج بس (وارد − منصرف)</td><td>"+n2(T.aIn-T.aOut)+"</td><td>الرصيد المفروض</td><td>"+n2(R.expect)+"</td><td>رصيد الكشف آخر الفترة</td><td>"+(R.sClose==null?"":n2(R.sClose))+"</td><td>فرق أول الفترة</td><td>"+(R.openDiff==null?"":n2(R.openDiff))+"</td><td>الفرق اللي مش متفسر</td><td>"+(R.diff==null?"":n2(R.diff))+"</td></tr>";
    return'<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>مطابقة كشف البنك</title></head><body><h2>مطابقة كشف البنك — '+esc(R.item.name||"")+" — "+esc(coName())+"</h2><p>"+esc(chips().join(" · "))+"</p><table><thead>"+head+"</thead><tbody>"+body+"</tbody><tfoot>"+sum+"</tfoot></table></body></html>"}
  window.igBkmOut=function(action){if(!S.res)return toast2("ارفع الكشف الأول","err");
    var rows=filtered(),base=igSafeFileName("مطابقة_كشف_البنك_"+(S.res.item.name||S.res.item.code)+"_"+S.res.from+"_"+S.res.to);
    if(action==="excel"){igSaveXlsx(xlsDoc(rows),base);toast2("تم تجهيز ملف Excel","ok");return}
    var html=printDoc(rows,false),flat=printDoc(rows,true),title="مطابقة كشف البنك";
    var pdf=typeof igHtmlStringToVectorPdf==="function"?function(){return igHtmlStringToVectorPdf(flat)}:undefined;
    openReportPreview(html,title,(typeof igArToLatin==="function"&&igArToLatin(title))||base,pdf)};

  /* ---------- التركيب في البرنامج ---------- */
  function patchNav(){try{if(typeof navGroups==="undefined"||!Array.isArray(navGroups))return;
    navGroups.forEach(function(g){if(!g||!Array.isArray(g.items))return;var i=g.items.findIndex(function(it){return it&&it.id==="bankReconciliation"});
      if(i<0||g.items.some(function(it){return it&&it.id===PG}))return;g.items.splice(i+1,0,{id:PG,icon:"🧾",label:TT,_o:TT})})}catch(e){console.warn("bkm nav",e)}}
  function wrapCanView(){if(typeof canView!=="function"||canView.__igBkm)return;var o=canView;
    var w=function(page){if(page===PG){try{return !!(o("bankReconciliation")||o("bankStatement"))}catch(e){return false}}return o.apply(this,arguments)};
    w.__igBkm=true;w.__orig=o;
    Object.keys(o).forEach(function(k){if(k!=="__orig"&&!(k in w))try{w[k]=o[k]}catch(e){}});
    try{canView=w}catch(e){window.canView=w}}
  function hookRoute(){try{
    if(!window.MOD_RECON_PAGES)window.MOD_RECON_PAGES={};
    if(!window.MOD_RECON_PAGES[PG])window.MOD_RECON_PAGES[PG]={t:TT,w:"بنك",ws:"البنوك",ic:"🧾",bkMatch:true};
    if(typeof window.viewModRecon==="function"&&!window.viewModRecon.__igBkm){var ov2=window.viewModRecon;window.viewModRecon=function(page){return page===PG?view():ov2.apply(this,arguments)};window.viewModRecon.__igBkm=true}
    else if(typeof window.viewModRecon!=="function"){window.viewModRecon=function(){return view()};window.viewModRecon.__igBkm=true}
    if(typeof window.renderModRecon==="function"&&!window.renderModRecon.__igBkm){var orn=window.renderModRecon;window.renderModRecon=function(){return currentPageSafe()===PG?render():orn.apply(this,arguments)};window.renderModRecon.__igBkm=true}
    else if(typeof window.renderModRecon!=="function"){window.renderModRecon=function(){return render()};window.renderModRecon.__igBkm=true}
  }catch(e){console.warn("bkm route",e)}}
  function install(){patchNav();wrapCanView();hookRoute();try{if(typeof renderNav==="function")renderNav()}catch(e){}}
  install();setTimeout(install,1500);setTimeout(install,5000);
  window.__igBkMatchApi={parseNum:parseNum,parseDate:parseDate,guessMap:guessMap,findHeader:findHeader,parseStmt:parseStmt,match:match,state:S,gotGrid:gotGrid};
})();
