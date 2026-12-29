/* ===== «إظهار المتأخرات أكبر من» — شاشة إجمالي المتأخرات (العملاء + الموردين) — 29/12/2026 =====
   خانة رقم جنب فلتر التاريخ. صفر (الافتراضي) = الشاشة زي ما هي.
   أي رقم أكبر من صفر: يظهر بس اللي إجمالي متأخراته أكبر من الرقم، والكروت وسطر الإجمالي
   والطباعة/PDF/Excel وطباعة كل الأقساط وصفحة الإجمالي كلها بتتحسب على اللي ظاهرين بس.
   الفلتر شغال بس جوه دوال الشاشة دي؛ لقطة overdue_snapshot ولوحة العملاء والإشعارات مش بتتأثر. */
(function(){
  "use strict";
  if (window.__igOvMin) return; window.__igOvMin = true;
  var ON = 0;                 // > 0 طول ما دالة من دوال الشاشة شغالة
  var VAL = { c: 0, s: 0 };   // آخر رقم لكل شاشة (عملاء / موردين) لحد ما البرنامج يتقفل
  function isSup(){ try{ return typeof window.igSupModeActive === "function" && !!window.igSupModeActive(); }catch(e){ return false; } }
  function key(){ return isSup() ? "s" : "c"; }
  function num(v){
    var t = String(v == null ? "" : v).replace(/[\u0660-\u0669]/g, function(d){ return String(d.charCodeAt(0) - 0x660); })
      .replace(/[\u06F0-\u06F9]/g, function(d){ return String(d.charCodeAt(0) - 0x6F0); })
      .replace(/[\u066B]/g, ".").replace(/[,\u066C\s]/g, "");
    var n = parseFloat(t); return isFinite(n) && n > 0 ? n : 0;
  }
  function fmt(n){ return (+n || 0).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 }); }
  function money(n){ return (+n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function curMin(){
    var el = document.getElementById("osMinAmt");
    if (el) { var n = num(el.value); VAL[key()] = n; return n; }
    return VAL[key()] || 0;
  }
  function cents(v){ return Math.round((+v || 0) * 100); }
  function keep(min){ var mc = cents(min); return function(x){ return cents(x && x.amount) > mc; }; }

  function wrap(name, mk){
    try{
      var o = window[name];
      if (typeof o !== "function") return false;
      for (var z = o, d = 0; z && d < 12; z = z.__orig, d++) if (z.__igOvMinW) return false;
      var w = mk(o); w.__igOvMinW = true; w.__orig = o; window[name] = w; return true;
    }catch(e){ console.warn("ovmin wrap", name, e); return false; }
  }
  function during(o){
    return function(){ ON++; try{ return o.apply(this, arguments); } finally { ON--; } };
  }

  var FIELD = '<label class="os-fld os-min-fld" title="يظهر بس اللي إجمالي متأخراته أكبر من الرقم ده — صفر يعني الكل">' +
    '<span>إظهار المتأخرات أكبر من</span>' +
    '<input id="osMinAmt" class="os-min-inp" type="text" inputmode="decimal" autocomplete="off" dir="ltr" value="__V__" ' +
    'onfocus="this.select()" oninput="igOvMinInput(this)" onchange="igOvMinCommit(this)" onkeydown="if(event.key===\'Enter\'){event.preventDefault();igOvMinCommit(this)}">' +
    '</label>';

  var tmr = null;
  var ONST = { "border-color": "#d4a72c", "background-color": "#fff6d6", "color": "#6b4e00", "box-shadow": "0 0 0 2px rgba(212,167,44,.22)" };
  function paint(el){
    if (!el) return;
    var on = num(el.value) > 0, f = el.closest(".os-min-fld");
    if (f) f.classList.toggle("os-min-on", on);
    for (var k in ONST) { if (on) el.style.setProperty(k, ONST[k], "important"); else el.style.removeProperty(k); }
    // موبايل: نفس مقاس باقي خانات الفلتر (زي js/310)
    var mob = window.innerWidth <= 700;
    for (var m in MOB) { if (mob) el.style.setProperty(m, MOB[m], "important"); else el.style.removeProperty(m); }
  }
  var MOB = { "height":"26px", "min-height":"26px", "max-height":"26px", "font-size":"11px", "line-height":"26px", "padding":"0 6px", "border-radius":"8px" };
  window.addEventListener("resize", function(){ paint(document.getElementById("osMinAmt")); });
  window.igOvMinInput = function(el){
    VAL[key()] = num(el.value); paint(el);
    clearTimeout(tmr);
    tmr = setTimeout(function(){ try{ window.renderOverdueSummary(); }catch(e){ console.warn("ovmin render", e); } }, 300);
  };
  window.igOvMinCommit = function(el){
    clearTimeout(tmr);
    var n = num(el.value); VAL[key()] = n;
    el.value = n > 0 ? fmt(n) : "0"; paint(el);
    try{ window.renderOverdueSummary(); }catch(e){ console.warn("ovmin render", e); }
  };

  function install(){
    // الشاشة: الخانة قبل زراير الطباعة
    wrap("viewOverdueSummary", function(o){ return function(){
      var h = o.apply(this, arguments);
      try{
        if (typeof h === "string" && h.indexOf('id="osMinAmt"') < 0) {
          var v = VAL[key()] || 0, f = FIELD.replace("__V__", v > 0 ? fmt(v) : "0");
          if (v > 0) f = f.replace('class="os-fld os-min-fld"', 'class="os-fld os-min-fld os-min-on"');
          var a = '<div class="os-actbar">';
          h = h.indexOf(a) >= 0 ? h.replace(a, f + a) : h.replace('<div class="os-filters-row os-kpi-row"', f + '<div class="os-filters-row os-kpi-row"');
        }
      }catch(e){ console.warn("ovmin view", e); }
      return h;
    }; });

    // الصفوف: الفلتر بيشتغل بس جوه دوال الشاشة
    wrap("overdueSummaryRows", function(o){ return function(){
      var r = o.apply(this, arguments);
      if (!ON || !Array.isArray(r)) return r;
      var min = curMin(); return min > 0 ? r.filter(keep(min)) : r;
    }; });

    // لقطة overdue_snapshot في الداتابيز لازم تفضل كاملة
    wrap("syncOverdueSnapshot", function(o){ return function(){
      var p = ON; ON = 0; try{ return o.apply(this, arguments); } finally { ON = p; }
    }; });

    wrap("renderOverdueSummary", function(o){ return function(){
      ON++;
      var r;
      try{ r = o.apply(this, arguments); } finally { ON--; }
      try{ afterRender(); }catch(e){ console.warn("ovmin after", e); }
      return r;
    }; });
    wrap("overdueSummaryExport", during);
    wrap("overdueAllPrint", during);
    wrap("overdueTotalsOnlyPrint", during);

    // عنوان التقارير المطبوعة (صفحة الإجمالي) — سطر «المتأخرات أكبر من»
    wrap("odRptHead", function(o){ return function(name){
      var h = o.apply(this, arguments);
      try{
        var min = ON ? curMin() : 0;
        if (min > 0 && !name && typeof h === "string" && /<\/div><\/div>$/.test(h))
          h = h.replace(/<\/div><\/div>$/, '<div>المتأخرات أكبر من: <b><span dir="ltr" style="unicode-bidi:isolate">' + money(min) + '</span></b></div></div></div>');
      }catch(e){}
      return h;
    }; });
    // Excel
    wrap("igSaveXlsx", function(o){ return function(html){
      try{
        var min = ON ? curMin() : 0;
        if (min > 0 && typeof html === "string" && html.indexOf("</p><table>") > 0 && html.indexOf("المتأخرات أكبر من") < 0) {
          var a = Array.prototype.slice.call(arguments);
          a[0] = html.replace("</p><table>", ' · المتأخرات أكبر من: <span dir="ltr" style="unicode-bidi:isolate">' + money(min) + "</span></p><table>");
          return o.apply(this, a);
        }
      }catch(e){}
      return o.apply(this, arguments);
    }; });
  }

  // «عدد العملاء»: لما الفلتر شغال يكتب «8 من 14 عميل»
  function afterRender(){
    var el = document.getElementById("osMinAmt"); if (!el) return;
    paint(el);
    var sm = document.getElementById("osSummary"); if (!sm) return;
    var min = num(el.value); if (!(min > 0)) return;
    var q = (document.getElementById("osSearch") && document.getElementById("osSearch").value || "").trim().toLowerCase();
    var asOf = overdueCut((document.getElementById("osAsOf") && document.getElementById("osAsOf").value) || window.overdueAsOf || overdueTodayStr());
    var all = 0, p = ON; ON = 0;
    try{
      all = (window.overdueSummaryRows.__orig || window.overdueSummaryRows)(asOf).filter(function(x){ return String(x.customer || "").toLowerCase().indexOf(q) >= 0; }).length;
    } finally { ON = p; }
    var c = sm.querySelectorAll(".os-kpi")[2]; if (!c) return;
    var ks = c.querySelector(".os-kpi-s"); if (!ks || ks.getAttribute("data-ovmin") === "1") return;
    ks.textContent = "من " + all + " " + ks.textContent.trim();
    ks.setAttribute("data-ovmin", "1"); ks.classList.add("os-min-of");
    ks.title = "ظاهر بس اللي متأخراتهم أكبر من " + fmt(min);
  }

  var css = document.createElement("style"); css.id = "igOvMinCss";
  css.textContent =
    '#content .os-filters-row .os-min-fld{flex:0 0 180px;max-width:200px}' +
    'html body #content #osMinAmt.os-min-inp{width:100%;box-sizing:border-box;text-align:center;font-weight:800;font-variant-numeric:tabular-nums}' +
    'html body #content .os-min-fld.os-min-on>span{color:#8a6d1d!important}' +
    'html body #content #osSummary .os-kpi .os-kpi-s.os-min-of{color:#8a6d1d!important;font-weight:800!important;white-space:nowrap}' +
    /* موبايل: الخانة في سطر لوحدها تحت (بحث/ترتيب/تاريخ)، و«اليوم» وزراير الطباعة في سطرهم زي ما هم */
    '@media (max-width:700px){' +
      'html body #content .os-filters-row.igmx-flt>.os-min-fld{grid-column:1 / -1!important;order:0!important;max-width:none!important}' +
      'html body #content .os-filters-row.igmx-flt>.os-today,html body #content .os-filters-row.igmx-flt>.os-actbar{order:1!important}' +
    '}';
  (document.head || document.documentElement).appendChild(css);

  install();
  // لو حاجة اتعرّفت متأخر (زي overdueTotalsOnlyPrint) نلفّها بعدين
  var n = 0, t = setInterval(function(){ install(); if (++n > 20) clearInterval(t); }, 500);
})();
