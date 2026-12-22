(function () {
  function set(el, p, v) { try { igSet(el, p, v); } catch (e) { } }
  function isMob() { try { return window.innerWidth <= 700; } catch (e) { return false; } }

  /* order total: page calc gives 0 but the order carries a total -> use it */
  function patchVal() {
    if (window.__ig66v) return;
    var f = window.acctOrderValue;
    if (typeof f !== 'function') return;
    window.acctOrderValue = function (o) {
      var v; try { v = f.apply(this, arguments); } catch (e) { v = 0; }
      if (!v && o && +o.total) return +o.total;
      return v;
    };
    window.__ig66v = 1;
  }

  /* approval toolbar: drop the "0" badges that squeeze the labels */
  function fixAp() {
    if (!document.getElementById('ig24ap')) return;
    var bs = document.querySelectorAll('#ig24ap .tool .bdg');
    for (var i = 0; i < bs.length; i++) {
      var t = (bs[i].textContent || '').trim();
      set(bs[i], 'display', t === '0' ? 'none' : 'grid');
    }
  }

  /* new sale order: put the (buried) back button in its own compact row */
  function fixSoBack() {
    if (!document.body.classList.contains('page-saleOrder')) return;
    var c = document.getElementById('content'); if (!c) return;
    var b = c.querySelector('.so-back-mob'); if (!b) return;
    var host = document.getElementById('ig22so') || c;
    var row = document.getElementById('ig66back');
    if (!row) {
      row = document.createElement('div'); row.id = 'ig66back';
      host.insertBefore(row, host.firstChild);
    }
    if (row.parentNode !== host) host.insertBefore(row, host.firstChild);
    if (b.parentNode !== row) row.appendChild(b);
  }

  var t = null;
  function sched() { clearTimeout(t); t = setTimeout(run, 140); } (window.__igPass = window.__igPass || []).push(run);
  function run() {
    if (!isMob()) return;
    try { patchVal(); } catch (e) { }
    try { fixAp(); } catch (e) { }
    try { fixSoBack(); } catch (e) { }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  window.addEventListener('resize', sched);
  document.addEventListener('click', function () { [120, 400, 900].forEach(function (d) { setTimeout(run, d); }); }, true);
  if (window.MutationObserver) new MutationObserver(sched).observe(document.body, { childList: true, subtree: true });
  setTimeout(run, 500); setTimeout(run, 1500); setTimeout(run, 3000);
})();
(function () {
  /* "+" new button in the top bar: the page hides it inline; show it as its own styled button */
  function tbNew() {
    var b = document.getElementById('tbNew');
    if (!b) return;
    /* place it right next to the gold account button at the far left of the bar */
    var u = document.querySelector('main .topbar .user') || document.querySelector('.topbar .user');
    if (u && u.parentElement === b.parentElement && b.nextElementSibling !== u) {
      u.parentElement.insertBefore(b, u);
    }
    b.style.setProperty('display', 'inline-flex', 'important');
    b.style.setProperty('align-items', 'center', 'important');
    b.style.setProperty('justify-content', 'center', 'important');
    b.style.setProperty('width', '36px', 'important');
    b.style.setProperty('height', '36px', 'important');
    b.style.setProperty('min-width', '0', 'important');
    b.style.setProperty('min-height', '0', 'important');
    b.style.setProperty('max-width', '36px', 'important');
    b.style.setProperty('padding', '0', 'important');
    b.style.setProperty('border', '0', 'important');
    b.style.setProperty('border-radius', '10px', 'important');
    b.style.setProperty('background', '#E6B325', 'important');
    b.style.setProperty('color', '#1a1200', 'important');
    b.style.setProperty('flex', 'none', 'important');
    var sp = b.querySelector('span');
    if (sp) sp.style.setProperty('display', 'none', 'important');
    var bd = b.querySelector('b');
    if (bd) { bd.style.setProperty('font-size', '22px', 'important'); bd.style.setProperty('line-height', '1', 'important'); bd.style.setProperty('font-weight', '700', 'important'); }
  }

  function isMob() { try { return window.innerWidth <= 700; } catch (e) { return false; } }
  /* post / unpost / view buttons: keep the glyph, drop the long word (title + aria-label keep the meaning) */
  function icons() {
    var bs = document.querySelectorAll('.cgm-sec .cgm-ic');
    for (var i = 0; i < bs.length; i++) {
      var b = bs[i];
      if (b.__igc) continue;
      var t = (b.textContent || '').trim();
      var m = t.match(/^[^\u0621-\u064Aa-zA-Z0-9]+/);
      if (m && t.length > m[0].trim().length) {
        b.setAttribute('data-igfull', t);
        b.textContent = m[0].trim();
        b.__igc = 1;
      }
    }
  }

  /* keep the company name in the top bar whole: shrink the name font a step,
     then tighten the icons, before anything is allowed to clip */
  function tw(el, txt, fs) {
    var cs = getComputedStyle(el);
    var c = tw.c || (tw.c = document.createElement('canvas'));
    var x = c.getContext('2d');
    x.font = (cs.fontWeight || '400') + ' ' + fs + 'px ' + (cs.fontFamily || 'sans-serif');
    return x.measureText(txt || '').width;
  }
  function fitName() {
    if (!isMob()) return;
    var tb = document.querySelector('main .topbar') || document.querySelector('.topbar');
    if (!tb) return;
    var sel = tb.querySelector('select');
    if (!sel) return;
    var txt = (sel.options[sel.selectedIndex] || {}).text || '';
    if (!txt) return;
    tb.classList.remove('ig-fit34');
    tb.style.setProperty('gap', '4px', 'important');
    sel.style.setProperty('max-width', 'none', 'important');
    sel.style.setProperty('width', '100%', 'important');
    sel.style.setProperty('flex', '1 1 auto', 'important');
    sel.style.setProperty('min-width', '0', 'important');
    sel.style.setProperty('padding-left', '26px', 'important');
    sel.style.setProperty('padding-right', '6px', 'important');
    var base = 11;
    sel.style.setProperty('font-size', base + 'px', 'important');
    var usable = function () { var c = getComputedStyle(sel); return sel.clientWidth - parseFloat(c.paddingLeft || 0) - parseFloat(c.paddingRight || 0); };
    var box = usable();
    if (tw(sel, txt, base) <= box) return;
    var steps = [base - 0.5, base - 1, base - 1.5, base - 2];
    for (var i = 0; i < steps.length; i++) {
      sel.style.setProperty('font-size', steps[i] + 'px', 'important');
      if (tw(sel, txt, steps[i]) <= box) return;
    }
    tb.classList.add('ig-fit34');
    tb.style.setProperty('gap', '3px', 'important');
    var box2 = usable();
    for (var j = 0; j < steps.length; j++) {
      sel.style.setProperty('font-size', steps[j] + 'px', 'important');
      if (tw(sel, txt, steps[j]) <= box2) return;
    }
  }


  /* custody rows: smaller button text, tighter padding, 30px touch target kept */
  function cgBtns() {
    if (!isMob()) return;
    var bs = document.querySelectorAll('.cgm-sec .cgm-acts button, .cgm-sec .cgm-acts .cgm-ok, .cgm-sec .cgm-ic');
    for (var i = 0; i < bs.length; i++) {
      var b = bs[i];
      if (b.classList.contains('cgm-ok')) {
        b.style.setProperty('font-size', '11px', 'important');
        continue;
      }
      b.style.setProperty('font-size', '10px', 'important');
      b.style.setProperty('line-height', '1', 'important');
      b.style.setProperty('padding', '0 5px', 'important');
      b.style.setProperty('height', '30px', 'important');
      b.style.setProperty('min-height', '30px', 'important');
      b.style.setProperty('min-width', '30px', 'important');
      b.style.setProperty('border-radius', '8px', 'important');
      b.style.setProperty('letter-spacing', '-.1px', 'important');
    }
    var heads = document.querySelectorAll('.cgm-sec .cgm-add');
    for (var j = 0; j < heads.length; j++) {
      heads[j].style.setProperty('font-size', '11px', 'important');
      heads[j].style.setProperty('padding', '0 8px', 'important');
      heads[j].style.setProperty('min-height', '34px', 'important');
    }
    var sps = document.querySelectorAll('.cgm-sec .cgm-add > span');
    for (var q = 0; q < sps.length; q++) sps[q].style.setProperty('font-size', '11px', 'important');
    var tots = document.querySelectorAll('.cgm-sec .cgm-add .tot');
    for (var k = 0; k < tots.length; k++) tots[k].style.setProperty('font-size', '12px', 'important');
    var lks2 = document.querySelectorAll('.cgm-sec .cgm-add .lk');
    for (var z = 0; z < lks2.length; z++) lks2[z].style.setProperty('font-size', '13px', 'important');
    var lks = document.querySelectorAll('.cgm-sec .cgm-lkbox');
    for (var m = 0; m < lks.length; m++) lks[m].style.setProperty('font-size', '10px', 'important');
  }

  var t = null;
  function run() { if (!isMob()) return; try { icons(); } catch (e) { } try { tbNew(); } catch (e) { } try { fitName(); } catch (e) { } try { cgBtns(); } catch (e) { } }
  function sched() { clearTimeout(t); t = setTimeout(run, 120); } (window.__igPass = window.__igPass || []).push(run);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  document.addEventListener('click', function () { [120, 400, 900].forEach(function (d) { setTimeout(run, d); }); }, true);
  if (window.MutationObserver) new MutationObserver(sched).observe(document.body, { childList: true, subtree: true });
  setTimeout(run, 500); setTimeout(run, 1500); setTimeout(run, 2600);
})();
(function () {
  function mob() { try { return window.innerWidth <= 700; } catch (e) { return false; } }
  function S(el, p, v) { if (el) igSet(el,p,v); }
  function run() {
    if (!mob()) return;
    var m = document.querySelector('.modal.igmx-txm');
    if (!m) return;
    /* 1) the duplicate "نوع الحركة" card: the choice already sits in the tabs above */
    var dup = m.querySelector('#igTxKindFld');
    if (dup) S(dup, 'display', 'none');
    /* 2) "بند المصروف" belongs to the distribution lines only */
    var ex = m.querySelector('#tx_expItemWrap');
    if (ex) S(ex, 'display', 'none');
    /* 3) stray "م" label of the auto number + a small read-only chip */
    var nl = m.querySelector('.tx-head-grid label[data-ic="hash"]');
    if (nl) { if (nl.textContent !== 'رقم الحركة') nl.textContent = 'رقم الحركة'; S(nl, 'font-size', '11px'); S(nl, 'white-space', 'nowrap'); S(nl, 'text-align', 'right'); }
    var no = m.querySelector('#tx_no');
    if (no) { S(no, 'flex', '1 1 auto'); S(no, 'min-width', '0'); S(no, 'width', '40px'); S(no, 'font-size', '11px'); S(no, 'text-align', 'center'); S(no, 'padding', '2px 4px'); S(no, 'height', '26px'); S(no, 'min-height', '0'); }
    /* 4) voice button: small icon inside its field, no letter text */
    var vx = m.querySelectorAll('.ig-vx-btn:not(.ig-vx-modal):not(.ig-vx-in)');
    for (var i = 0; i < vx.length; i++) { S(vx[i], 'width', '26px'); S(vx[i], 'height', '26px'); S(vx[i], 'min-width', '26px'); S(vx[i], 'font-size', '0'); S(vx[i], 'position', 'absolute'); S(vx[i], 'left', '6px'); S(vx[i], 'top', '50%'); S(vx[i], 'transform', 'translateY(-50%)'); S(vx[i], 'z-index', '2'); }
    /* 4b) long explanatory notes inside labels: deleted, not shortened */
    var sp = m.querySelectorAll('.mbody label span');
    for (var n = 0; n < sp.length; n++) {
      var tx = (sp[n].textContent || '').trim();
      if (tx.indexOf('(') === 0 || tx.indexOf('الخطوة') > -1) S(sp[n], 'display', 'none');
    }
    /* 5) one type scale */
    var t = m.querySelector('#mdlTitle1'); if (t) { S(t, 'font-size', '15px'); S(t, 'font-weight', '800'); S(t, 'color', '#0f2a52'); }
    var kindRow = m.querySelector('.tx-kind');
    if (kindRow) { S(kindRow, 'display', 'flex'); S(kindRow, 'flex-wrap', 'wrap'); S(kindRow, 'gap', '5px'); }
    var tabs = m.querySelectorAll('.tx-kind-btn');
    for (var j = 0; j < tabs.length; j++) {
      S(tabs[j], 'flex', '0 0 calc(50% - 3px)'); S(tabs[j], 'width', 'calc(50% - 3px)'); S(tabs[j], 'max-width', 'calc(50% - 3px)');
      S(tabs[j], 'min-width', '0'); S(tabs[j], 'font-size', '10.5px'); S(tabs[j], 'height', '30px'); S(tabs[j], 'padding', '0 4px');
      S(tabs[j], 'white-space', 'nowrap'); S(tabs[j], 'overflow', 'visible'); S(tabs[j], 'text-overflow', 'clip');
    }
    try { rows(m); } catch (e) { }
    var lb = m.querySelectorAll('.mbody label'); for (var k = 0; k < lb.length; k++) { S(lb[k], 'font-size', '11px'); S(lb[k], 'line-height', '1.3'); S(lb[k], 'margin', '0 0 3px'); S(lb[k], 'font-weight', '700'); }
    var inp = m.querySelectorAll('.mbody .inp, .mbody select, .mbody input, .mbody textarea'); for (var q = 0; q < inp.length; q++) { S(inp[q], 'font-size', '12px'); }
    var flds = m.querySelectorAll('.mbody .fld'); for (var f = 0; f < flds.length; f++) { S(flds[f], 'margin-bottom', '8px'); }
    var allF = m.querySelectorAll('.mbody .fld');
    for (var st = 0; st < allF.length; st++) {
      var lbT = (allF[st].querySelector('label') || {}).textContent || '';
      if (lbT.indexOf('الحالة') > -1) {
        var sel = allF[st].querySelector('select,.inp');
        if (sel) { S(sel, 'flex', '0 0 150px'); S(sel, 'width', '150px'); S(sel, 'min-width', '92px'); S(sel, 'max-width', '70%'); S(sel, 'border-radius', '999px'); S(sel, 'background', '#eef2f8'); S(sel, 'font-size', '11px'); S(sel, 'font-weight', '700'); S(sel, 'color', '#0f2a52'); S(sel, 'text-align', 'center'); S(sel, 'padding', '0 10px'); }
        break;
      }
    }
    var kd = m.querySelector('#igTxKindLbl'); if (kd) S(kd, 'font-size', '12px');
    /* 6) footer hierarchy: save first, then post, then save+new, cancel last */
    var foot = m.querySelector('.mfoot');
    if (foot) {
      S(foot, 'display', 'grid'); S(foot, 'grid-template-columns', '1fr 1fr'); S(foot, 'gap', '8px'); S(foot, 'padding', '8px 10px 10px');
      var order = { 'txSavePostBtn': 2 };
      var bs = foot.querySelectorAll('button');
      for (var z = 0; z < bs.length; z++) {
        var b = bs[z], txt = (b.innerText || '').replace(/\s+/g, ' ').trim();
        S(b, 'width', '100%'); S(b, 'max-width', 'none'); S(b, 'min-width', '0'); S(b, 'margin', '0'); S(b, 'height', '44px'); S(b, 'min-height', '0'); S(b, 'border-radius', '10px'); S(b, 'font-size', '13px');
        if (b.id === 'txSavePostBtn') { S(b, 'order', '2'); S(b, 'background', '#0f2a52'); S(b, 'color', '#fff'); S(b, 'border', '1px solid #0f2a52'); }
        else if (b.id === 'txSaveNewBtn') { S(b, 'order', '3'); S(b, 'background', '#fff'); S(b, 'color', '#334155'); S(b, 'border', '1px solid #cbd5e1'); }
        else if (/إلغاء/.test(txt)) { S(b, 'order', '4'); S(b, 'background', '#fff'); S(b, 'border', '1px solid #cbd5e1'); S(b, 'color', '#64748b'); }
        else { S(b, 'order', '1'); S(b, 'background', '#d4a017'); S(b, 'color', '#1f1605'); S(b, 'border', '1px solid #b8890f'); S(b, 'font-weight', '800'); }
      }
    }
  }


  function rows(m) {
    var fs = m.querySelectorAll('.tx-head-grid > .fld, .tx-form-grid > .fld, #tx_allocBlock > .fld');
    for (var i = 0; i < fs.length; i++) {
      var f = fs[i];
      if (f.id === 'igTxKindFld' || f.id === 'tx_expItemWrap') continue;
      if (f.style.display === 'none') { S(f, 'display', 'none'); continue; }
      S(f, 'display', 'flex'); S(f, 'flex-direction', 'row'); S(f, 'flex-wrap', 'nowrap'); S(f, 'align-items', 'center'); S(f, 'gap', '8px'); S(f, 'margin', '0 0 8px'); S(f, 'grid-column', 'auto'); S(f, 'width', 'auto'); S(f, 'min-width', '0');
      var l = f.querySelector('label');
      if (l) { S(l, 'align-self', 'center'); var hs = l.getAttribute('data-ic') === 'hash' || !!f.querySelector('#tx_no'); S(l, 'flex', hs ? '0 0 auto' : '0 0 86px'); S(l, 'width', hs ? 'auto' : '86px'); S(l, 'margin', '0 0 3px'); S(l, 'text-align', 'right'); S(l, 'white-space', 'nowrap'); S(l, 'overflow', 'hidden'); S(l, 'text-overflow', 'ellipsis'); }
      for (var k = 0; k < f.children.length; k++) {
        var c = f.children[k];
        if (c.tagName === 'LABEL' || c.id === 'tx_status' || c.id === 'tx_no') continue;
        S(c, 'flex', '1 1 auto'); S(c, 'min-width', '0'); S(c, 'width', 'auto');
      }
    }
  }

  window.__igTxPass = run;
  var t = null;
  function sched() { clearTimeout(t); t = setTimeout(run, 100); } (window.__igPass = window.__igPass || []).push(run);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sched); else sched();
  document.addEventListener('click', function () { [80, 300, 700].forEach(function (d) { setTimeout(run, d); }); }, true);
  if (window.MutationObserver) new MutationObserver(sched).observe(document.body, { childList: true, subtree: true });
  setTimeout(run, 600); setTimeout(run, 1600);
})();
(function () {
  /* rep66: mobile layout for the two reports.
     - «إجمالي المتأخرات المستحقة لكل عميل»: the wide table becomes one card per customer.
     - «أرصدة العملاء» + «إجمالي المتأخرات»: the report header is compressed and the filters sit in two compact rows.
     Nothing is removed from the data: every number the table had is on the card, and the per-customer print button is kept.
     The page CSS is !important-heavy and earlier passes write inline styles, so every value here is set inline with important. */

  function isMob() { try { return window.innerWidth <= 700; } catch (e) { return false; } }
  function txt(el) { return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
  function st(el, props) {
    if (!el || !el.style) return;
    for (var k in props) {
      try {
        if (el.style.getPropertyValue(k) === props[k] && el.style.getPropertyPriority(k) === 'important') continue;
        el.style.setProperty(k, props[k], 'important');
      } catch (e) { }
    }
  }
  function all(sel, root) { try { return (root || document).querySelectorAll(sel); } catch (e) { return []; } }
  function each(sel, root, props) { var l = all(sel, root); for (var i = 0; i < l.length; i++) st(l[i], props); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }


  /* the small icon inside the report title is what pushes the title past the card edge,
     so it goes and the text takes the full width of the card (two lines allowed) */
  var EMOJI = /^\s*[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}]\uFE0F?\s*/u;
  function stripEmoji(el) {
    var kids = el.childNodes;
    for (var j = 0; j < kids.length; j++) {
      var n = kids[j];
      if (n.nodeType !== 3) continue;
      var t = n.nodeValue || '';
      var cleaned = t.replace(EMOJI, '');
      if (cleaned !== t) n.nodeValue = cleaned;
    }
  }
  function titleFit(h2s) {
    for (var i = 0; i < h2s.length; i++) {
      var h2 = h2s[i];
      var sv = h2.querySelector('svg');
      if (sv) st(sv, { 'display': 'none' });
      var clean = (h2.textContent || '').replace(EMOJI, '').replace(/\s+/g, ' ').trim();
      if (clean && h2.__igTitle !== clean) { h2.textContent = clean; h2.__igTitle = clean; }
      st(h2, {
        'display': 'block', 'width': '100%', 'max-width': '100%', 'min-width': '0',
        'margin': '0', 'padding': '0 3px 0 0', 'text-align': 'right', 'white-space': 'normal',
        'overflow': 'visible', 'text-overflow': 'clip', 'float': 'none'
      });
    }
  }

  function mark() {
    var roots = document.querySelectorAll('#content .overdue-summary-page, #content .igcb');
    for (var i = 0; i < roots.length; i++) {
      if (roots[i].getAttribute('data-igrep') !== '1') roots[i].setAttribute('data-igrep', '1');
    }
  }

  /* ---------------- shared: header compressed to two or three lines ---------------- */
  var BTN = {
    'flex': '0 0 auto', 'width': '30px', 'height': '30px', 'min-width': '30px', 'max-width': '30px', 'min-height': '0', 'max-height': '30px',
    'padding': '0', 'margin': '0', 'font-size': '0', 'line-height': '0', 'border-radius': '9px',
    'display': 'inline-flex', 'align-items': 'center', 'justify-content': 'center'
  };
  var ICON = { 'width': '16px', 'height': '16px', 'margin': '0' };

  function headBar(bar) {
    st(bar, {
      'display': 'flex', 'align-items': 'center', 'gap': '6px', 'padding': '0 2px',
      'margin': '0 0 6px', 'min-height': '0', 'flex-wrap': 'nowrap'
    });
    var first = bar.querySelector('div');
    if (first) st(first, { 'display': 'block', 'flex': '1 1 auto', 'min-width': '0' });
    each('h2', bar, {
      'display': 'block', 'font-size': '12.5px', 'line-height': '1.25', 'margin': '0',
      'font-weight': '800', 'white-space': 'normal', 'overflow': 'visible',
      'text-overflow': 'clip', 'min-width': '0', 'text-align': 'right', 'padding': '0'
    });
    titleFit(bar.querySelectorAll('h2'));
    if (first) each(':scope > div', first, { 'font-size': '9.5px', 'line-height': '1.25', 'margin-top': '1px', 'color': '#64748b' });
    each('.spacer', bar, { 'display': 'none' });
    var bts = bar.querySelectorAll(':scope > button');
    for (var bi = 0; bi < bts.length; bi++) {
      st(bts[bi], BTN);
      st(bts[bi], { 'overflow': 'hidden', 'white-space': 'nowrap' });
      var ch = bts[bi].children;
      for (var ci = 0; ci < ch.length; ci++) {
        if (ch[ci].tagName && ch[ci].tagName.toLowerCase() === 'svg') continue;
        st(ch[ci], { 'display': 'none' });
      }
      var sv = bts[bi].querySelector('svg');
      if (sv) st(sv, ICON);
    }
  }

  /* ---------------- shared: filters visible, two compact rows ---------------- */
  var FLD = { 'display': 'flex', 'flex-direction': 'column', 'align-items': 'stretch', 'gap': '1px', 'min-width': '0', 'width': 'auto', 'margin': '0', 'padding': '0', 'justify-content': 'flex-end' };
  var LBL = { 'font-size': '9.5px', 'line-height': '1.1', 'color': '#64748b', 'margin': '0', 'font-weight': '700', 'white-space': 'nowrap', 'overflow': 'hidden', 'text-overflow': 'ellipsis' };
  var INP = { 'height': '26px', 'min-height': '26px', 'font-size': '11px', 'padding': '0 6px', 'border-radius': '8px', 'width': '100%', 'box-sizing': 'border-box' };
  var MINI = { 'height': '24px', 'min-height': '24px', 'font-size': '9.5px', 'padding': '0 6px', 'border-radius': '8px', 'margin': '0', 'display': 'inline-flex', 'align-items': 'center', 'justify-content': 'center', 'gap': '3px', 'white-space': 'nowrap' };

  function filterGrid(grid) {
    st(grid, {
      'display': 'grid', 'grid-template-columns': 'repeat(3, minmax(0, 1fr))', 'grid-auto-flow': 'row',
      'gap': '3px 6px', 'padding': '0', 'margin': '0', 'min-height': '0', 'background': 'transparent', 'border': '0'
    });
    each(':scope > .igmx-ft', grid, { 'display': 'none' });
    each(':scope > .fld, :scope > .os-fld, :scope > .ig-dp', grid, FLD);
    each(':scope > .fld > label, :scope > .os-fld > span, :scope > .ig-dp > label, :scope > .ig-dp > .ig-dp-lbl', grid, LBL);
    each('.inp, select.inp, input.inp, input[type=date], input[type=search], input[type=number]', grid, INP);
    each('input[type=date]', grid, { 'font-size': '10px', 'padding': '0 4px' });
    each(':scope > .fld select, :scope > .os-fld select, :scope > .ig-dp select', grid, {
      'appearance': 'none', '-webkit-appearance': 'none', 'background-image': 'url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'8\' height=\'5\' viewBox=\'0 0 8 5\'><path d=\'M1 1l3 3 3-3\' fill=\'none\' stroke=\'%2364748b\' stroke-width=\'1.4\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/></svg>")',
      'background-repeat': 'no-repeat', 'background-position': 'left 5px center', 'background-size': '8px 5px',
      'padding': '0 6px 0 18px', 'height': '26px', 'min-height': '26px', 'max-height': '26px',
      'font-size': '10px', 'line-height': '26px', 'width': '100%', 'box-sizing': 'border-box'
    });
    each('.ig-dt-hint, small', grid, { 'display': 'none' });
    each('.fld > button, :scope > .os-today, .os-today', grid, MINI);
    each('.fld > button svg, .os-today svg', grid, { 'width': '13px', 'height': '13px' });
  }

  /* ---------------- report «أرصدة العملاء» ---------------- */
  function custBal() {
    var root = document.querySelector('#content .igcb');
    if (!root) return;
    try { dropHints(root); } catch (e) { }
    var card = root.querySelector(':scope > .card');
    var head = root.querySelector(':scope > .page-head');
    if (card && head && head.parentElement !== card) card.insertBefore(head, card.firstChild);
    if (head) st(head, { 'padding': '0 2px 6px', 'margin': '0', 'border': '0', 'background': 'transparent', 'box-shadow': 'none' });
    headBar(head || root.querySelector('.page-head'));
    /* the title keeps a real gap from the card edge on the right */
    each('.page-head h2', root, { 'padding': '0 9px 0 0' });
    var pb = root.querySelectorAll('.page-head button > span'); for (var pi = 0; pi < pb.length; pi++) if (pb[pi].querySelector('svg')) st(pb[pi], { 'display': 'inline-flex' });
    if (card) {
      st(card, { 'padding': '6px 10px 8px 6px', 'margin': '0 0 5px', 'border-radius': '10px' });
      each(':scope > .head', card, { 'display': 'none' });
      each(':scope > .body', card, { 'padding': '0', 'margin': '0' });
    }
    filterGrid(root.querySelector('.igmx-flt'));
    /* the chips row under the card repeated the same five filters as plain text: the controls above are the single filter UI */
    each('.cb-scope', root, { 'display': 'none' });
    var g = root.querySelector('.igmx-flt');
    if (g) {
      st(g, { 'grid-template-columns': 'repeat(4, minmax(0, 1fr))' });
      var dts = g.querySelectorAll('input[type=date]');
      for (var di = 0; di < dts.length; di++) {
        var df = dts[di].closest('.fld');
        if (df) st(df, { 'grid-column': 'span 2' });
      }
      var flds = g.querySelectorAll(':scope > .fld');
      var rst = flds[flds.length - 1];
      if (rst && !rst.querySelector('input, select')) {
        st(rst, { 'display': 'flex', 'flex-direction': 'column', 'align-items': 'stretch', 'justify-content': 'flex-end', 'gap': '1px', 'padding': '0' });
        each('label', rst, { 'display': 'none' });
        each('button', rst, { 'height': '26px', 'min-height': '26px', 'max-height': '26px', 'font-size': '9px', 'padding': '0 4px', 'border-radius': '8px', 'width': '100%', 'white-space': 'nowrap' });
      }
    }
    var sels = root.querySelectorAll('.igmx-flt select');
    for (var si = 0; si < sels.length; si++) {
      var sel = sels[si];
      if (sel.__igShort) continue;
      sel.__igShort = 1;
      for (var oi = 0; oi < sel.options.length; oi++) {
        var o = sel.options[oi];
        var map = { 'تنازلي: من الأكبر للأصغر': 'الأكبر أولاً', 'تصاعدي: من الأصغر للأكبر': 'الأصغر أولاً', 'مع الأرصدة الصفرية': 'مع الصفرية', 'بدون الأرصدة الصفرية': 'بدون الصفرية' };
        if (map[o.text]) o.text = map[o.text];
      }
    }
    var dp = root.querySelector('.ig-dp');
    if (dp) {
      var qsel = dp.querySelector('select');
      if (qsel) {
        st(qsel, { 'display': 'none' });
        var box = dp.querySelector('.ig-chips');
        if (!box) { box = document.createElement('div'); box.className = 'ig-chips'; dp.appendChild(box); }
        var qsig = '';
        for (var qq = 0; qq < qsel.options.length; qq++) qsig += qsel.options[qq].text + '|';
        if (box.__sig !== qsig) {
          box.__sig = qsig;
          box.innerHTML = '';
          for (var qi = 1; qi < qsel.options.length; qi++) {
            (function (opt) {
              var chip = document.createElement('button');
              chip.type = 'button';
              chip.className = 'ig-chip';
              chip.textContent = opt.text;
              chip.__val = opt.value;
              chip.onclick = function () {
                qsel.value = opt.value;
                qsel.dispatchEvent(new Event('change', { bubbles: true }));
                setTimeout(run, 150);
              };
              box.appendChild(chip);
            })(qsel.options[qi]);
          }
        }
        st(box, { 'display': 'flex', 'gap': '3px', 'flex-wrap': 'nowrap', 'width': '100%' });
        var qchips = box.querySelectorAll('.ig-chip');
        for (var qc = 0; qc < qchips.length; qc++) {
          var on = qsel.value && qchips[qc].__val === qsel.value;
          st(qchips[qc], on
            ? { 'background': '#C9A227', 'color': '#fff', 'border-color': '#C9A227' }
            : { 'background': '#fff', 'color': '#334155', 'border-color': '#e2e8f0' });
        }
        each('.ig-chip', box, {
          'height': '26px', 'min-height': '26px', 'flex': '1 1 0', 'min-width': '0', 'padding': '0 4px',
          'font-size': '9px', 'font-weight': '700', 'border-radius': '8px', 'border': '1px solid #e2e8f0',
          'background': '#fff', 'color': '#334155', 'white-space': 'nowrap', 'overflow': 'hidden',
          'text-overflow': 'ellipsis', 'box-shadow': 'none', 'margin': '0', 'line-height': '1'
        });
      }
      st(dp, { 'grid-column': '1 / -1' });
    }

    var tbl = root.querySelector('.cbt');
    if (tbl) {
      st(tbl, { 'width': '100%', 'min-width': '0' });
      each('thead th', tbl, { 'font-size': '9.5px', 'padding': '4px 5px', 'line-height': '1.15' });
      each('thead th.cd', tbl, { 'width': '80px', 'min-width': '80px', 'white-space': 'nowrap', 'overflow': 'visible' });
      each('thead th:first-child', tbl, { 'width': '24px', 'min-width': '24px', 'padding': '4px 3px' });
      each('tbody td', tbl, { 'font-size': '11px', 'padding': '5px', 'line-height': '1.2', 'height': 'auto' });
      each('tbody td.nm', tbl, { 'font-size': '11.5px', 'font-weight': '700' });
      each('tbody td.n', tbl, { 'font-size': '11.5px', 'font-weight': '800' });
      each('tfoot td', tbl, { 'font-size': '11px', 'padding': '5px' });
    }
    each('.tbx-note', root, { 'font-size': '9.5px', 'margin-top': '4px', 'line-height': '1.3' });
  }

  /* ---------------- report «إجمالي المتأخرات» ---------------- */
  function moveNote(root) {
    var note = root.querySelector('.igx-note-os');
    var sub = root.querySelector(':scope > .head small');
    var body = root.querySelector('.body');
    var count = root.querySelector('#osCount');
    if (!body) return;
    var line = body.querySelector('.ig-os-note');
    if (!line) {
      line = document.createElement('div');
      line.className = 'ig-os-note';
      if (count && count.parentElement === body) body.insertBefore(line, count.nextElementSibling);
      else body.appendChild(line);
    }
    if (sub && sub.parentElement !== line) line.appendChild(sub);
    if (note && note.parentElement !== line) {
      if (sub && sub.parentElement === line && !line.querySelector('.ig-sep')) {
        var sep = document.createElement('span');
        sep.className = 'ig-sep';
        sep.textContent = ' · ';
        line.appendChild(sep);
      }
      line.appendChild(note);
    }
    if (sub) st(sub, { 'display': 'inline', 'font-size': '9.5px', 'line-height': '1.3', 'margin': '0', 'color': '#64748b', 'font-weight': '600', 'white-space': 'normal' });
    if (note) {
      note.classList.add('ig-os-note-t');
      st(note, {
        'display': 'inline', 'font-size': '9.5px', 'line-height': '1.3', 'color': '#64748b',
        'margin': '0', 'padding': '0', 'background': 'transparent', 'border': '0', 'box-shadow': 'none',
        'white-space': 'normal'
      });
    }
    st(line, { 'display': 'block', 'font-size': '9.5px', 'line-height': '1.3', 'color': '#64748b', 'margin': '4px 0 0', 'padding': '0', 'background': 'transparent', 'border': '0' });
  }

  function overdueHead(root) {
    var head = root.querySelector(':scope > .head');
    if (!head) return;
    st(root, { 'padding': '0', 'border-radius': '12px' });
    st(head, { 'display': 'flex', 'align-items': 'flex-start', 'gap': '6px', 'padding': '6px 8px', 'flex-wrap': 'nowrap', 'min-height': '0' });
    var first = head.querySelector('div');
    if (first) st(first, { 'flex': '1 1 auto', 'min-width': '0' });
    each('h2', head, { 'font-size': '12.5px', 'line-height': '1.25', 'font-weight': '800' });
    titleFit(head.querySelectorAll('h2'));
    each('small', head, { 'display': 'block', 'font-size': '9.5px', 'line-height': '1.2', 'margin-top': '1px', 'color': '#6b7a90', 'font-weight': '600' });
    each('.spacer', head, { 'display': 'none' });
    each(':scope > button', head, BTN);
    each(':scope > button svg', head, ICON);
  }

  function overdueBody(root) {
    each(':scope > .body', root, { 'display': 'block', 'padding': '7px 8px 9px' });
    each('.os-filters', root, { 'padding': '0', 'margin': '0 0 6px', 'background': 'transparent', 'border': '0', 'box-shadow': 'none', 'border-radius': '0' });
    each('.os-filters-row', root, { 'margin': '0' });
    filterGrid(root.querySelector('.os-filters-row.igmx-flt'));
    each('.os-actbar', root, { 'grid-column': '2 / -1', 'display': 'flex', 'gap': '4px', 'margin': '0', 'padding': '0', 'flex-wrap': 'nowrap' });
    each('.os-actbar > button', root, {
      'flex': '1 1 0', 'height': '28px', 'min-height': '28px', 'max-height': '28px', 'font-size': '9px',
      'line-height': '1.05', 'padding': '0 3px', 'border-radius': '8px', 'margin': '0',
      'display': 'inline-flex', 'align-items': 'center', 'justify-content': 'center', 'gap': '2px',
      'white-space': 'normal', 'overflow': 'visible', 'text-overflow': 'clip', 'text-align': 'center'
    });
    var og = root.querySelector('.os-filters-row.igmx-flt');
    if (og) st(og, { 'grid-template-columns': 'repeat(8, minmax(0, 1fr))' });
    var searchFld = root.querySelector('#osSearch');
    if (searchFld && searchFld.closest('.os-fld')) {
      st(searchFld.closest('.os-fld'), { 'grid-column': 'span 2' });
      if (searchFld.getAttribute('placeholder') !== 'اسم العميل') searchFld.setAttribute('placeholder', 'اسم العميل');
    }
    var sortFld = root.querySelector('#osSort');
    if (sortFld && sortFld.closest('.os-fld')) st(sortFld.closest('.os-fld'), { 'grid-column': 'span 3' });
    if (sortFld) {
      st(sortFld, { 'font-size': '10px', 'padding': '0 4px 0 18px' });
      var OVMAP = { 'أعلى مبلغ متأخر': 'الأعلى مبلغًا', 'متوسط التأخير (يوم)': 'متوسط التأخير' };
      for (var so = 0; so < sortFld.options.length; so++) {
        var ot = sortFld.options[so];
        if (OVMAP[ot.text]) ot.text = OVMAP[ot.text];
      }
    }
    var dateFld = root.querySelector('#osAsOf');
    if (dateFld && dateFld.closest('.os-fld')) st(dateFld.closest('.os-fld'), { 'grid-column': 'span 3' });
    var abtns = root.querySelectorAll('.os-actbar > button');
    for (var ai = 0; ai < abtns.length; ai++) {
      var ach = abtns[ai].children;
      for (var aj = 0; aj < ach.length; aj++) st(ach[aj], { 'display': 'none' });
      stripEmoji(abtns[ai]);
    }

    var kpi = root.querySelector('#osSummary');
    if (kpi) {
      st(kpi, { 'display': 'grid', 'grid-template-columns': 'repeat(2, minmax(0, 1fr))', 'gap': '4px', 'margin': '4px 0 4px', 'padding': '0' });
      each('.os-kpi', kpi, { 'padding': '3px 6px', 'border-radius': '8px', 'min-height': '0', 'display': 'flex', 'flex-wrap': 'wrap', 'align-items': 'baseline', 'gap': '2px', 'box-shadow': 'none' });
      each('.os-kpi-l', kpi, { 'font-size': '9px', 'line-height': '1.1', 'width': '100%', 'margin': '0', 'white-space': 'nowrap', 'overflow': 'hidden', 'text-overflow': 'ellipsis', 'display': 'block' });
      var kk = kpi.querySelectorAll('.os-kpi');
      for (var ki = 0; ki < kk.length; ki++) {
        var kv = kk[ki].querySelector('.os-kpi-v'), ks = kk[ki].querySelector('.os-kpi-s');
        if (!kv || !ks) continue;
        var row = kk[ki].querySelector('.ig-kv-row');
        if (!row) {
          row = document.createElement('span');
          row.className = 'ig-kv-row';
          kv.parentNode.insertBefore(row, kv);
          row.appendChild(kv);
          row.appendChild(ks);
        }
        st(row, { 'display': 'flex', 'align-items': 'baseline', 'gap': '2px', 'width': '100%', 'min-width': '0' });
      }
      each('.os-kpi-v', kpi, { 'font-size': '13.5px', 'line-height': '1.1', 'font-weight': '900', 'margin': '0', 'display': 'inline-block', 'width': 'auto', 'flex': '0 0 auto' });
      each('.os-kpi-s', kpi, { 'font-size': '9px', 'line-height': '1.1', 'margin': '0', 'display': 'inline-block', 'width': 'auto', 'flex': '0 0 auto' });
    }
    each('.ig-hs-hint', root, { 'display': 'none' });
    /* the wide table stays in the DOM for printing; on screen the card list replaces it */
    /* the table itself is the screen view: compact rows, sticky header, no horizontal scroll */
    each('.os-count', root, { 'margin-top': '6px', 'padding': '5px 8px', 'font-size': '9.5px', 'gap': '6px', 'border-radius': '8px', 'line-height': '1.35' });
    each('.os-count b', root, { 'font-size': '10px' });
    each('.os-upcoming-row', root, {
      'margin-top': '4px', 'padding': '4px 7px', 'border-radius': '8px', 'font-size': '9.5px',
      'font-weight': '700', 'gap': '3px 8px', 'line-height': '1.25'
    });
    each('.os-upcoming-row svg', root, { 'width': '11px', 'height': '11px', 'margin': '0' });
  }

  function overdueTable(root) {
    var wrap = root.querySelector('.os-tbl-wrap');
    if (!wrap) return;
    st(wrap, {
      'display': 'block', 'overflow': 'visible', 'width': '100%', 'max-width': '100%', 'min-width': '0',
      'padding': '0', 'margin': '0 0 4px', 'max-height': 'none', 'border-radius': '9px', 'background': '#fff'
    });
    var tbl = wrap.querySelector('table');
    if (tbl) st(tbl, { 'width': '100%', 'min-width': '0', 'table-layout': 'fixed', 'border-collapse': 'collapse', 'margin': '0' });
    var TH = {
      'position': 'sticky', 'top': '0', 'z-index': '3', 'font-size': '7.5px', 'line-height': '1.15',
      'padding': '3px 1px', 'white-space': 'nowrap', 'word-break': 'keep-all', 'overflow': 'visible',
      'text-align': 'center', 'vertical-align': 'middle', 'height': 'auto', 'letter-spacing': '0'
    };
    each('thead th', wrap, TH);
    /* the long header captions are what made the header a vertical stack: the columns stay,
       the caption gets the short name the customer uses */
    var HEAD = ['العميل', 'إجمالي<br>المتأخر', 'رصيد<br>العميل', 'أيام<br>التأخير', 'أقساط', 'أوامر<br>بيع', 'طباعة'];
    var ths = wrap.querySelectorAll('thead th');
    for (var hi = 0; hi < ths.length && hi < HEAD.length; hi++) {
      if (ths[hi].getAttribute('data-igh') !== HEAD[hi]) {
        ths[hi].innerHTML = HEAD[hi];
        ths[hi].setAttribute('data-igh', HEAD[hi]);
      }
    }
    each('thead th:nth-child(1)', wrap, { 'width': '31%', 'text-align': 'right' });
    each('thead th:nth-child(2)', wrap, { 'width': '17%' });
    each('thead th:nth-child(3)', wrap, { 'width': '17%' });
    each('thead th:nth-child(4)', wrap, { 'width': '12%' });
    each('thead th:nth-child(5)', wrap, { 'width': '8%' });
    each('thead th:nth-child(6)', wrap, { 'width': '8%' });
    each('thead th:nth-child(7)', wrap, { 'width': '7%' });
    each('tbody td', wrap, {
      'font-size': '9px', 'line-height': '1.15', 'padding': '2px 2px', 'height': 'auto',
      'white-space': 'nowrap', 'overflow': 'hidden', 'text-overflow': 'ellipsis', 'text-align': 'center', 'vertical-align': 'middle'
    });
    each('tbody td.os-cust', wrap, { 'font-size': '8.5px', 'font-weight': '700', 'text-align': 'right', 'letter-spacing': '0' });
    each('tbody td.os-amt, tbody td.os-bal', wrap, { 'font-size': '9px', 'font-weight': '800', 'font-variant-numeric': 'tabular-nums' });
    each('tbody td.os-days', wrap, { 'font-size': '8.5px' });
    each('tbody tr', wrap, { 'height': 'auto' });
    each('tfoot td', wrap, { 'font-size': '9px', 'padding': '3px 2px', 'height': 'auto', 'line-height': '1.15' });
    var btns = wrap.querySelectorAll('tbody button');
    for (var bi = 0; bi < btns.length; bi++) {
      var btn = btns[bi];
      st(btn, {
        'width': '19px', 'height': '19px', 'min-width': '19px', 'max-width': '19px', 'min-height': '0', 'max-height': '19px',
        'padding': '0', 'margin': '0', 'font-size': '0', 'line-height': '0', 'border-radius': '6px',
        'display': 'inline-flex', 'align-items': 'center', 'justify-content': 'center'
      });
      var kids = btn.children;
      for (var ki = 0; ki < kids.length; ki++) {
        if (kids[ki].tagName && kids[ki].tagName.toLowerCase() === 'svg') continue;
        st(kids[ki], { 'display': 'none' });
      }
      each('svg', btn, { 'width': '12px', 'height': '12px', 'margin': '0', 'display': 'inline-block', 'visibility': 'visible' });
    }
  }

  function cards(root) {
    var body = root.querySelector('.body');
    var tbody = root.querySelector('#osBody');
    var wrap = root.querySelector('.os-tbl-wrap');
    if (!body || !tbody) return;
    var foot = root.querySelector('#osFoot');
    var first = tbody.querySelector('tr');
    var sig = tbody.querySelectorAll('tr').length + '|' + (first ? txt(first) : '') + '|' + (foot ? txt(foot) : '');

    var box = body.querySelector('.ig-os-cards');
    if (!box) {
      box = document.createElement('div');
      box.className = 'ig-os-cards';
      if (wrap && wrap.parentElement === body) body.insertBefore(box, wrap);
      else body.appendChild(box);
    }
    if (box.__sig === sig) return;
    box.__sig = sig;

    var rows = tbody.querySelectorAll('tr');
    var frag = document.createDocumentFragment();
    var n = 0;
    for (var i = 0; i < rows.length; i++) {
      var tds = rows[i].children;
      if (!tds || tds.length < 3) continue;
      var name = txt(tds[0]);
      if (!name) continue;
      n++;
      var amount = txt(tds[1]);
      var balance = txt(tds[2]);
      var days = txt(tds[3]);
      var cnt = txt(tds[4]);
      var orders = txt(tds[5]);
      var neg = (tds[2].className || '').indexOf('os-bal-neg') >= 0 ? ' neg' : '';
      var card = document.createElement('div');
      card.className = 'ig-os-card';
      card.innerHTML = '<div class="ig-oc-top"><span class="ig-oc-name">' + esc(name) + '</span></div>' +
        '<div class="ig-oc-mid">' +
        '<div class="ig-oc-b"><span class="ig-oc-l">إجمالي المستحق</span><span class="ig-oc-v">' + esc(amount) + '</span></div>' +
        '<div class="ig-oc-b"><span class="ig-oc-l">رصيد العميل</span><span class="ig-oc-v2' + neg + '">' + esc(balance) + '</span></div>' +
        '</div>' +
        '<div class="ig-oc-meta">' +
        (days ? '<span>' + esc(days.replace(' يوم', '')) + ' يوم تأخير</span>' : '') +
        (cnt ? '<span>' + esc(cnt) + ' أقساط</span>' : '') +
        (orders ? '<span>' + esc(orders) + ' أمر بيع</span>' : '') +
        '</div>';
      var src = tds[6] ? tds[6].querySelector('button') : null;
      var btn = src ? src.cloneNode(true) : null;
      if (btn) {
        btn.className = 'btn ghost ig-oc-print';
        btn.innerHTML = '🖨';
        if (!btn.getAttribute('title')) btn.setAttribute('title', 'طباعة الأقساط المتأخرة لهذا العميل');
        btn.setAttribute('aria-label', 'طباعة أقساط ' + name);
        var meta = card.querySelector('.ig-oc-meta');
        if (meta) meta.appendChild(btn);
      }
      frag.appendChild(card);
    }

    var tot = '';
    if (foot) {
      var ftds = foot.querySelectorAll('tr td');
      if (ftds.length >= 6) {
        var lbl = txt(ftds[0]).replace(/^الإجمالي العام\s*/, '');
        tot = '<div class="ig-os-tot"><span>' + esc(lbl || 'الإجمالي') + '</span>' +
          '<span>إجمالي المستحق <b>' + esc(txt(ftds[1])) + '</b></span>' +
          '<span>رصيد العملاء <b>' + esc(txt(ftds[2])) + '</b></span>' +
          '<span>' + esc(txt(ftds[4])) + ' قسط</span></div>';
      }
    }
    if (!n) {
      var em = document.createElement('div');
      em.className = 'ig-os-card';
      em.innerHTML = '<div class="ig-oc-name" style="font-size:11px;font-weight:700;color:#8a94a6">لا توجد متأخرات مطابقة</div>';
      frag.appendChild(em);
      tot = '';
    }
    box.innerHTML = '';
    box.appendChild(frag);
    if (tot) box.insertAdjacentHTML('beforeend', tot);
    box.__sig = sig;
  }

  /* the yellow «اسحب الجدول» strip: on these two reports the table is a card list, so the strip goes.
     It also has to leave the DOM, because an earlier pass hides its parent (.body) when it finds it. */
  function dropHints(root) {
    var hints = root.querySelectorAll('.ig-hs-hint');
    for (var i = 0; i < hints.length; i++) { try { hints[i].parentNode.removeChild(hints[i]); } catch (e) { } }
  }

  function overdue() {
    var root = document.querySelector('#content .overdue-summary-page');
    if (!root) return;
    try { dropHints(root); } catch (e) { }
    try { overdueHead(root); } catch (e) { }
    try { overdueBody(root); } catch (e) { }
    try { moveNote(root); } catch (e) { }
    try { overdueTable(root); } catch (e) { }
    each('.ig-os-cards', root, { 'display': 'none' });
  }

  /* printing from the phone keeps the original table, not the card list */
  window.addEventListener('beforeprint', function () {
    var w = document.querySelector('#content .overdue-summary-page .os-tbl-wrap');
    if (w) st(w, { 'display': 'block' });
    var c = document.querySelector('#content .ig-os-cards');
    if (c) st(c, { 'display': 'none' });
  });
  window.addEventListener('afterprint', function () {
    var c = document.querySelector('#content .ig-os-cards');
    if (c) st(c, { 'display': 'block' });
    var w = document.querySelector('#content .overdue-summary-page .os-tbl-wrap');
    if (w) st(w, { 'display': 'none' });
  });

  var t = null;
  function run() {
    if (!isMob()) return;
    try { mark(); } catch (e) { }
    try { custBal(); } catch (e) { }
    try { overdue(); } catch (e) { }
  }
  function sched() { clearTimeout(t); t = setTimeout(run, 120); } (window.__igPass = window.__igPass || []).push(run);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  document.addEventListener('click', function () { [120, 400, 900].forEach(function (d) { setTimeout(run, d); }); }, true);
  if (window.MutationObserver) new MutationObserver(sched).observe(document.body, { childList: true, subtree: true });
  setTimeout(run, 500); setTimeout(run, 1500); setTimeout(run, 2600);
  igPoll(run, 800);
})();
