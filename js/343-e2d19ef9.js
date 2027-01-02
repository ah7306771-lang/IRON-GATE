/* igMobBankAdj (30/12): mobile fixes
   1) لوحة البنك: الجدولين تحت بعض بعرض الشاشة.
   2) جداول السكرول على الموبايل: الصف المخفي يفضل مخفي (تفاصيل مطابقة البنوك المقفولة، فلاتر البحث).
   3) شاشة تسوية العميل/المورد: اللي الشاشة بتخفيه يفضل مخفي (طريقة السداد في التسوية المدينة)،
      وحقلين في السطر والعنوان فوق الحقل زي ترتيب الديسكتوب. */
(function () {
  if (window.__igMobBankAdj) return; window.__igMobBankAdj = 1;
  var css = "@media (max-width:900px){\n/* 1) لوحة البنك: جدول آخر الحركات وجدول المصاريف تحت بعض بعرض الشاشة */\nhtml body #content #bkbdBody>div[style*=\"grid-template-columns\"]{grid-template-columns:minmax(0,1fr)!important}\n/* 2) جداول السكرول: الصف المخفي (تفاصيل مقفولة أو فلتر بحث) يفضل مخفي */\nhtml body #content:not(#z1#z2#z3#z4#z5#z6#z7#z8#z9#z10#z11#z12#z13#z14) table.ig-tscroll tr[hidden],\nhtml body #content:not(#z1#z2#z3#z4#z5#z6#z7#z8#z9#z10#z11#z12#z13#z14) table.ig-tscroll tr[style*=\"display: none\"],\nhtml body #content:not(#z1#z2#z3#z4#z5#z6#z7#z8#z9#z10#z11#z12#z13#z14) table.ig-tscroll tr[style*=\"display:none\"]{display:none!important}\n}\n@media (max-width:700px){\n/* 3) شاشة التسوية: اللي الشاشة بتخفيه يفضل مخفي (طريقة السداد في التسوية المدينة وغيرها) */\nhtml.igmx body #modalBackdrop:not(#q1#q2#q3#q4#q5#q6#q7#q8#q9#q10#q11#q12#q13#q14#q15#q16)>.modal.igmx-txm.p1-adj:not(#w1#w2#w3#w4#w5#w6) .mbody [style*=\"display: none\"],\nhtml.igmx body #modalBackdrop:not(#q1#q2#q3#q4#q5#q6#q7#q8#q9#q10#q11#q12#q13#q14#q15#q16)>.modal.igmx-txm.p1-adj:not(#w1#w2#w3#w4#w5#w6) .mbody [style*=\"display:none\"]{display:none!important}\n/* 4) شاشة التسوية: حقلين في السطر، العنوان فوق الحقل */\nhtml.igmx body #modalBackdrop:not(#q1#q2#q3#q4#q5#q6#q7#q8#q9#q10#q11#q12#q13#q14#q15#q16)>.modal.igmx-txm.p1-adj:not(#w1#w2#w3#w4#w5#w6) .tx-head-grid,\nhtml.igmx body #modalBackdrop:not(#q1#q2#q3#q4#q5#q6#q7#q8#q9#q10#q11#q12#q13#q14#q15#q16)>.modal.igmx-txm.p1-adj:not(#w1#w2#w3#w4#w5#w6) .tx-form-grid{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;column-gap:8px!important;row-gap:8px!important;align-items:end!important}\nhtml.igmx body #modalBackdrop:not(#q1#q2#q3#q4#q5#q6#q7#q8#q9#q10#q11#q12#q13#q14#q15#q16)>.modal.igmx-txm.p1-adj:not(#w1#w2#w3#w4#w5#w6) .tx-head-grid>.fld,\nhtml.igmx body #modalBackdrop:not(#q1#q2#q3#q4#q5#q6#q7#q8#q9#q10#q11#q12#q13#q14#q15#q16)>.modal.igmx-txm.p1-adj:not(#w1#w2#w3#w4#w5#w6) .tx-form-grid>.fld{display:flex!important;flex-direction:column!important;align-items:stretch!important;gap:3px!important;margin:0!important;padding:0!important;border:0!important;min-width:0!important;width:auto!important;grid-column:auto!important;justify-self:stretch!important;max-width:none!important}\nhtml.igmx body #modalBackdrop:not(#q1#q2#q3#q4#q5#q6#q7#q8#q9#q10#q11#q12#q13#q14#q15#q16)>.modal.igmx-txm.p1-adj:not(#w1#w2#w3#w4#w5#w6) .tx-head-grid>.fld>label,\nhtml.igmx body #modalBackdrop:not(#q1#q2#q3#q4#q5#q6#q7#q8#q9#q10#q11#q12#q13#q14#q15#q16)>.modal.igmx-txm.p1-adj:not(#w1#w2#w3#w4#w5#w6) .tx-form-grid>.fld>label{flex:none!important;width:auto!important;max-width:100%!important;margin:0!important;padding:0 2px!important;font-size:11px!important;line-height:1.3!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}\nhtml.igmx body #modalBackdrop:not(#q1#q2#q3#q4#q5#q6#q7#q8#q9#q10#q11#q12#q13#q14#q15#q16)>.modal.igmx-txm.p1-adj:not(#w1#w2#w3#w4#w5#w6) .tx-head-grid>.fld>label small,\nhtml.igmx body #modalBackdrop:not(#q1#q2#q3#q4#q5#q6#q7#q8#q9#q10#q11#q12#q13#q14#q15#q16)>.modal.igmx-txm.p1-adj:not(#w1#w2#w3#w4#w5#w6) .tx-form-grid>.fld>label small{display:none!important}\nhtml.igmx body #modalBackdrop:not(#q1#q2#q3#q4#q5#q6#q7#q8#q9#q10#q11#q12#q13#q14#q15#q16)>.modal.igmx-txm.p1-adj:not(#w1#w2#w3#w4#w5#w6) .tx-head-grid>.fld>:not(label),\nhtml.igmx body #modalBackdrop:not(#q1#q2#q3#q4#q5#q6#q7#q8#q9#q10#q11#q12#q13#q14#q15#q16)>.modal.igmx-txm.p1-adj:not(#w1#w2#w3#w4#w5#w6) .tx-form-grid>.fld>:not(label){flex:none!important;width:100%!important;max-width:100%!important;min-width:0!important}\nhtml.igmx body #modalBackdrop:not(#q1#q2#q3#q4#q5#q6#q7#q8#q9#q10#q11#q12#q13#q14#q15#q16)>.modal.igmx-txm.p1-adj:not(#w1#w2#w3#w4#w5#w6) .tx-head-grid>.fld .inp,\nhtml.igmx body #modalBackdrop:not(#q1#q2#q3#q4#q5#q6#q7#q8#q9#q10#q11#q12#q13#q14#q15#q16)>.modal.igmx-txm.p1-adj:not(#w1#w2#w3#w4#w5#w6) .tx-form-grid>.fld .inp{width:100%!important;min-height:38px!important;height:38px!important;padding:6px 10px!important;border:1px solid #dfe4ea!important;border-radius:10px!important;background:#fff!important;font-size:13px!important;box-sizing:border-box!important}\nhtml.igmx body #modalBackdrop:not(#q1#q2#q3#q4#q5#q6#q7#q8#q9#q10#q11#q12#q13#q14#q15#q16)>.modal.igmx-txm.p1-adj:not(#w1#w2#w3#w4#w5#w6) .fld textarea.inp{height:auto!important;min-height:52px!important}\n/* نوع التسوية والعميل والملاحظات بعرض السطر كله */\nhtml.igmx body #modalBackdrop:not(#q1#q2#q3#q4#q5#q6#q7#q8#q9#q10#q11#q12#q13#q14#q15#q16)>.modal.igmx-txm.p1-adj:not(#w1#w2#w3#w4#w5#w6) #tx_adjustmentKindWrap,\nhtml.igmx body #modalBackdrop:not(#q1#q2#q3#q4#q5#q6#q7#q8#q9#q10#q11#q12#q13#q14#q15#q16)>.modal.igmx-txm.p1-adj:not(#w1#w2#w3#w4#w5#w6) .fld:has(> textarea){grid-column:1 / -1!important}\nhtml.igmx body #modalBackdrop:not(#q1#q2#q3#q4#q5#q6#q7#q8#q9#q10#q11#q12#q13#q14#q15#q16)>.modal.igmx-txm.p1-adj:not(#w1#w2#w3#w4#w5#w6) .fld .ss-wrap .inp,html.igmx body #modalBackdrop:not(#q1#q2#q3#q4#q5#q6#q7#q8#q9#q10#q11#q12#q13#q14#q15#q16)>.modal.igmx-txm.p1-adj:not(#w1#w2#w3#w4#w5#w6) .fld input.ss-input{height:38px!important;min-height:38px!important;line-height:1.2!important}\nhtml.igmx body #modalBackdrop:not(#q1#q2#q3#q4#q5#q6#q7#q8#q9#q10#q11#q12#q13#q14#q15#q16)>.modal.igmx-txm.p1-adj:not(#w1#w2#w3#w4#w5#w6) .tx-head-grid,html.igmx body #modalBackdrop:not(#q1#q2#q3#q4#q5#q6#q7#q8#q9#q10#q11#q12#q13#q14#q15#q16)>.modal.igmx-txm.p1-adj:not(#w1#w2#w3#w4#w5#w6) .tx-form-grid{align-items:start!important}\n/* نوع السداد لو جوه الفورم (تسوية المورد): أول سطر بعرض الشاشة */\nhtml.igmx body #modalBackdrop:not(#q1#q2#q3#q4#q5#q6#q7#q8#q9#q10#q11#q12#q13#q14#q15#q16)>.modal.igmx-txm.p1-adj:not(#w1#w2#w3#w4#w5#w6) .tx-head-grid>.p1-cnt-fld,html.igmx body #modalBackdrop:not(#q1#q2#q3#q4#q5#q6#q7#q8#q9#q10#q11#q12#q13#q14#q15#q16)>.modal.igmx-txm.p1-adj:not(#w1#w2#w3#w4#w5#w6) .tx-head-grid>.p1-s2s-fld{grid-column:1 / -1!important;order:-2!important}\n}\n";
  try { var st = document.createElement('style'); st.id = 'igMobBankAdjCss'; st.textContent = css; (document.head || document.documentElement).appendChild(st); } catch (e) { }

  function mob() { try { return window.innerWidth <= 700; } catch (e) { return false; } }
  function isFld(e) {
    var p = e && e.parentElement;
    return !!(e && e.classList && e.classList.contains('fld') && p && p.classList && (p.classList.contains('tx-head-grid') || p.classList.contains('tx-form-grid')));
  }
  function wide(e) { return e.id === 'tx_adjustmentKindWrap' || e.classList.contains('p1-cnt-fld') || e.classList.contains('p1-s2s-fld') || !!e.querySelector(':scope > textarea'); }
  var F = { 'flex-direction': 'column', 'flex-wrap': 'nowrap', 'align-items': 'stretch', 'gap': '3px', 'margin': '0', 'margin-bottom': '0', 'width': 'auto', 'min-width': '0' };
  var L = { 'flex': 'none', 'width': 'auto', 'align-self': 'stretch', 'margin': '0', 'text-align': 'right' };
  var C = { 'flex': 'none', 'width': '100%', 'min-width': '0' };
  var NO = { 'flex': 'none', 'width': '100%', 'height': '38px', 'min-height': '38px', 'padding': '6px 10px', 'font-size': '13px', 'text-align': 'right' };
  function map(e, p, v) {
    if (!e || !e.closest || !e.closest('.modal.igmx-txm.p1-adj') || !mob()) return v;
    if (isFld(e)) {
      if (p === 'display') return v === 'none' ? v : 'flex';
      if (p === 'grid-column') return wide(e) ? '1 / -1' : 'auto';
      return F.hasOwnProperty(p) ? F[p] : v;
    }
    var pa = e.parentElement;
    if (pa && isFld(pa)) {
      if (e.tagName === 'LABEL') return L.hasOwnProperty(p) ? L[p] : v;
      if (e.id === 'tx_no') return NO.hasOwnProperty(p) ? NO[p] : v;
      return C.hasOwnProperty(p) ? C[p] : v;
    }
    return v;
  }
  function wrap() {
    var o = window.igSet;
    if (typeof o !== 'function' || o.__igAdj2) return;
    var w = function (e, p, v) { try { v = map(e, p, String(v)); } catch (x) { } return o.call(this, e, p, v); };
    w.__igAdj2 = 1; window.igSet = w;
  }
  wrap();
  /* أول فتح للشاشة: إعادة تطبيق ترتيب 310 بعد التغليف */
  function pass() { try { if (mob() && document.querySelector('.modal.igmx-txm.p1-adj') && typeof window.__igTxPass === 'function') window.__igTxPass(); } catch (e) { } }
  document.addEventListener('click', function () { setTimeout(pass, 950); }, true);
  setTimeout(wrap, 0); setTimeout(wrap, 1500);
})();
