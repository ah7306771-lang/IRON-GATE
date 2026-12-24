/* عارض المرفقات جوه البرنامج من غير تنزيل — PDF وصور ونص. قراءة بس */
(function(){"use strict";
var V={url:"",blob:null,name:"",mime:"",zoom:1,pdf:null,tok:0};
function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function kindOf(name,mime){var m=String(mime||"").toLowerCase(),n=String(name||"").toLowerCase();
  if(m.indexOf("pdf")>=0||/\.pdf$/.test(n))return"pdf";
  if(m.indexOf("image/")===0||/\.(png|jpe?g|gif|webp|bmp|svg)$/.test(n))return"img";
  if(m.indexOf("text/")===0||/\.(txt|csv|json|xml|log)$/.test(n))return"txt";return""}
function b64Blob(b64,mime){var bin=atob(String(b64||"")),u=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new Blob([u],{type:mime||"application/octet-stream"})}
async function pdfLib(){if(typeof _glLoadPdfJs==="function")return await _glLoadPdfJs();if(window.pdfjsLib)return window.pdfjsLib;
  await new Promise(function(res,rej){var s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";s.onload=res;s.onerror=function(){rej(new Error("تعذر تحميل مكتبة عرض PDF — تأكد من الاتصال بالإنترنت"))};document.head.appendChild(s)});
  if(!window.pdfjsLib)throw new Error("تعذر تحميل مكتبة عرض PDF");window.pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";return window.pdfjsLib}
function close(){var d=document.getElementById("igAttViewDlg");if(d)d.remove();V.tok++;if(V.url){try{URL.revokeObjectURL(V.url)}catch(e){}}V.url="";V.blob=null;V.pdf=null;document.removeEventListener("keydown",onKey,true)}
function onKey(e){if(e.key==="Escape"){e.stopPropagation();close()}}
function download(){if(!V.url)return;var a=document.createElement("a");a.href=V.url;a.download=V.name||"مرفق";document.body.appendChild(a);a.click();a.remove()}
function shell(){var old=document.getElementById("igAttViewDlg");if(old)old.remove();
  var bt="height:34px;min-width:34px;padding:0 12px;border-radius:8px;border:1.5px solid #d4a017;background:#fff8e1;color:#0f2a52;font-weight:800;font-size:13px;cursor:pointer;font-family:inherit;display:inline-flex;align-items:center;justify-content:center;gap:4px";
  var d=document.createElement("div");d.id="igAttViewDlg";d.style.cssText="position:fixed;inset:0;z-index:10080;background:rgba(10,25,49,.72);display:flex;align-items:center;justify-content:center;padding:10px;direction:rtl";
  d.innerHTML='<div style="background:#fff;border-radius:14px;border-top:4px solid #d4a017;width:min(1100px,100%);height:min(94vh,100%);display:flex;flex-direction:column;box-shadow:0 18px 50px rgba(0,0,0,.4);overflow:hidden">'+
   '<div style="display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1.5px solid #d4a017;flex-wrap:nowrap">'+
   '<b id="igAvName" style="flex:1;min-width:0;font-size:15px;color:#0f2a52;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">👁 '+esc(V.name)+'</b>'+
   '<span id="igAvZoom" style="display:none;gap:6px;align-items:center"><button type="button" style="'+bt+'" onclick="igAttViewZoom(-1)" title="تصغير">−</button><span id="igAvPct" style="font-weight:800;color:#0f2a52;font-size:12px;min-width:42px;text-align:center">100%</span><button type="button" style="'+bt+'" onclick="igAttViewZoom(1)" title="تكبير">+</button></span>'+
   '<button type="button" style="'+bt+'" onclick="igAttViewDownload()">⬇ <span class="igav-t">تنزيل</span></button>'+
   '<button type="button" style="'+bt+';background:#0f2a52;color:#f5d67a;border-color:#0f2a52" onclick="igAttViewClose()">✕ <span class="igav-t">إغلاق</span></button></div>'+
   '<div id="igAvBody" style="flex:1;overflow:auto;background:#eef2f7;text-align:center;padding:12px;-webkit-overflow-scrolling:touch"><div style="padding:40px;color:#475569;font-weight:700">⏳ جاري فتح المرفق…</div></div></div>'+
   '<style>@media(max-width:560px){#igAttViewDlg{padding:0!important}#igAttViewDlg>div{height:100%!important;border-radius:0!important}#igAttViewDlg .igav-t{display:none}}</style>';
  d.addEventListener("click",function(e){if(e.target===d)close()});document.body.appendChild(d);document.addEventListener("keydown",onKey,true)}
function msg(h){var b=document.getElementById("igAvBody");if(b)b.innerHTML='<div style="padding:40px 16px;color:#475569;font-weight:700;line-height:1.9">'+h+'</div>'}
async function paintPdf(){var b=document.getElementById("igAvBody"),tok=++V.tok;if(!b||!V.pdf)return;b.innerHTML="";var pct=document.getElementById("igAvPct");if(pct)pct.textContent=Math.round(V.zoom*100)+"%";
  var avail=Math.max(260,b.clientWidth-24),dpr=Math.min(window.devicePixelRatio||1,2);
  for(var p=1;p<=V.pdf.numPages;p++){var page=await V.pdf.getPage(p);if(tok!==V.tok)return;var base=page.getViewport({scale:1}),sc=avail/base.width*V.zoom,vp=page.getViewport({scale:sc*dpr});
    var c=document.createElement("canvas");c.width=Math.floor(vp.width);c.height=Math.floor(vp.height);c.style.cssText="width:"+Math.floor(vp.width/dpr)+"px;height:"+Math.floor(vp.height/dpr)+"px;display:block;margin:0 auto 12px;background:#fff;box-shadow:0 2px 10px rgba(15,42,82,.18);max-width:none";
    b.appendChild(c);await page.render({canvasContext:c.getContext("2d"),viewport:vp}).promise;if(tok!==V.tok)return}}
async function show(){var k=kindOf(V.name,V.mime);V.url=URL.createObjectURL(V.blob);var b=document.getElementById("igAvBody");if(!b)return;
  if(k==="img"){document.getElementById("igAvZoom").style.display="inline-flex";b.innerHTML='<img id="igAvImg" src="'+V.url+'" alt="" style="max-width:100%;height:auto;background:#fff;box-shadow:0 2px 10px rgba(15,42,82,.18)">';return}
  if(k==="txt"){var t=await V.blob.text();b.innerHTML='<pre style="text-align:left;direction:ltr;white-space:pre-wrap;background:#fff;padding:14px;border-radius:8px;font-size:13px;margin:0">'+esc(t)+'</pre>';return}
  if(k==="pdf"){try{var lib=await pdfLib();var buf=await V.blob.arrayBuffer();V.pdf=await lib.getDocument({data:new Uint8Array(buf),disableFontFace:true,standardFontDataUrl:"https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/standard_fonts/",cMapUrl:"https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/cmaps/",cMapPacked:true}).promise;document.getElementById("igAvZoom").style.display="inline-flex";await paintPdf()}
    catch(e){if(document.getElementById("igAvBody"))document.getElementById("igAvBody").innerHTML='<iframe src="'+V.url+'" style="width:100%;height:100%;border:0;background:#fff"></iframe>'}return}
  msg("الملف ده («"+esc(V.name)+"») نوعه مش بيتعرض جوه البرنامج.<br>استخدم زرار «⬇ تنزيل» عشان تفتحه.")}
window.igAttViewClose=close;window.igAttViewDownload=download;
window.igAttViewZoom=function(d){V.zoom=Math.max(.5,Math.min(3,Math.round((V.zoom+d*.25)*100)/100));var pct=document.getElementById("igAvPct");if(pct)pct.textContent=Math.round(V.zoom*100)+"%";
  var im=document.getElementById("igAvImg");if(im){im.style.maxWidth="none";im.style.width=Math.round(V.zoom*100)+"%";return}if(V.pdf)paintPdf()};
/* blob جاهز (ملف لسه متحفظش) */
window.igAttViewBlob=function(name,mime,blob){close();V.name=name||"مرفق";V.mime=mime||(blob&&blob.type)||"";V.blob=blob;V.zoom=1;shell();show().catch(function(e){msg("تعذر عرض المرفق: "+esc(e&&e.message||e))})};
/* قراءة المرفق من جدول في قاعدة البيانات (file_name,mime_type,data base64) */
/* ===== تخزين المرفقات في Supabase Storage (باكت doc-attachments) =====
   الصف في الجدول فيه الاسم والنوع والحجم و storage_path بس. الصفوف القديمة (data base64) بتتقري زي ما هي وبتتنقل للتخزين في الخلفية. */
var BUCKET="doc-attachments";
function curCo(){try{if(typeof CUR_CO!=="undefined"&&CUR_CO)return String(CUR_CO)}catch(e){}return "01"}
function seg(x){return String(x==null?"":x).replace(/[^A-Za-z0-9_-]/g,"_").slice(0,60)||"x"}
function uid(){try{if(crypto&&crypto.randomUUID)return crypto.randomUUID()}catch(e){}return Date.now().toString(36)+Math.random().toString(36).slice(2,10)}
function extOf(n){var m=String(n||"").match(/\.([A-Za-z0-9]{1,8})$/);return m?"."+m[1].toLowerCase():""}
function tag(table){return table==="treasury_attachments"?"treasury":"gl"}
async function put(table,parts,file,name,mime,co){var path=seg(co||curCo())+"/"+tag(table)+"/"+parts.map(seg).join("/")+"/"+uid()+extOf(name||file&&file.name);
  var r=await sb.storage.from(BUCKET).upload(path,file,{contentType:mime||file&&file.type||"application/octet-stream",upsert:false});if(r.error)throw r.error;return path}
/* رفع ملف جديد + إنشاء الصف. row = الحقول التانية (entry_id, entry_kind …) */
window.igAttCreate=async function(table,parts,file,row){var path=await put(table,parts,file,file.name,file.type);
  var rec=Object.assign({},row||{},{file_name:file.name,mime_type:file.type||"application/octet-stream",size:file.size,storage_path:path,data:null});
  var r=await sb.from(table).insert(rec);if(r.error){try{await sb.storage.from(BUCKET).remove([path])}catch(e){}throw r.error}return path};
/* نقل صف قديم (data) للتخزين، من غير ما نمسح data */
async function migrate(table,row,blob){if(!row||row.storage_path||!row.id)return;try{var parts=table==="treasury_attachments"?[row.entry_kind||"entry",row.entry_id]:[row.entry_id];
  var path=await put(table,parts,blob,row.file_name,row.mime_type,row.company_id);var u=await sb.from(table).update({storage_path:path}).eq("id",row.id).is("storage_path",null).select("id");
  if(u.error||!(u.data||[]).length){try{await sb.storage.from(BUCKET).remove([path])}catch(e){}}}catch(e){console.warn("att migrate",e)}}
/* هات الملف كـ Blob */
window.igAttGetBlob=async function(table,id){var r=await sb.from(table).select("id,company_id,entry_id"+(table==="treasury_attachments"?",entry_kind":"")+",file_name,mime_type,storage_path").eq("id",id).single();if(r.error)throw r.error;var row=r.data||{},blob;
  if(row.storage_path){var d=await sb.storage.from(BUCKET).download(row.storage_path);if(d.error)throw d.error;blob=d.data;if(row.mime_type&&blob.type!==row.mime_type)blob=new Blob([blob],{type:row.mime_type})}
  else{var q=await sb.from(table).select("data").eq("id",id).single();if(q.error)throw q.error;blob=b64Blob(q.data&&q.data.data,row.mime_type);migrate(table,row,blob)}
  return{name:row.file_name||"attachment",mime:row.mime_type||blob.type||"",blob:blob}};
window.igAttDownloadRow=async function(table,id){try{var f=await window.igAttGetBlob(table,id);var url=URL.createObjectURL(f.blob),a=document.createElement("a");a.href=url;a.download=f.name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url)},4e3)}
  catch(e){toast("تعذر تنزيل المرفق: "+(e&&e.message||e),"err")}};
/* حذف الصف ثم الملف */
window.igAttDeleteRow=async function(table,id){var r=await sb.from(table).select("storage_path").eq("id",id).maybeSingle();var p=r&&r.data&&r.data.storage_path;var d=await sb.from(table).delete().eq("id",id);if(d.error)throw d.error;
  if(p){try{await sb.storage.from(BUCKET).remove([p])}catch(e){}}};
/* نقل كل الصفوف القديمة للشركة الحالية (مرة في الجلسة) */
window.igAttMigrateAll=async function(){if(window.__igAttMig)return;window.__igAttMig=1;var T=["gl_entry_attachments","treasury_attachments"];for(var t=0;t<T.length;t++){try{
  var r=await sb.from(T[t]).select("id").is("storage_path",null).not("data","is",null).limit(30);if(r.error)continue;var ids=(r.data||[]).map(function(x){return x.id});
  for(var i=0;i<ids.length;i++){try{await window.igAttGetBlob(T[t],ids[i])}catch(e){}}}catch(e){}}};
setTimeout(function(){try{if(typeof sb!=="undefined"&&sb&&sb.storage){sb.auth.getSession().then(function(s){if(s&&s.data&&s.data.session)window.igAttMigrateAll()})}}catch(e){}},9000);
window.igAttViewRow=async function(table,id,title){close();V.name=title||"مرفق";V.zoom=1;shell();
  try{var f=await window.igAttGetBlob(table,id);V.name=f.name||V.name;V.mime=f.mime;
    var n=document.getElementById("igAvName");if(n)n.textContent="👁 "+V.name;V.blob=f.blob;await show()}
  catch(e){msg("تعذر فتح المرفق: "+esc(e&&e.message||e))}};
})();
(function(){try{var s=document.createElement("style");s.id="igAttBoxCss";s.textContent="@media(max-width:600px){.ig-att-box .ig-att-row{flex-wrap:wrap!important;padding:9px 12px!important;gap:8px!important}.ig-att-box .ig-att-row>div:last-child{flex:1 1 100%!important;justify-content:flex-end}.ig-att-box .ig-att-row button,.ig-att-box .ig-att-row label{height:34px!important;padding:0 10px!important;font-size:12.5px!important}.ig-att-box .ig-att-row:has(>div:last-child>label:only-child){flex-wrap:nowrap!important}.ig-att-box .ig-att-row>div:last-child:has(>label:only-child){flex:0 0 auto!important}}html body .ig-dlg-bg{z-index:10120!important}";document.head.appendChild(s)}catch(e){}})();
