
(function(){
  "use strict";
  if (window.__gzProUltraV1) return;
  window.__gzProUltraV1 = true;

  var LS = {
    get: function(k, d){ try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch(e){ return d; } },
    set: function(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
  };

  /* ============ LOGIN (safe version — only password toggle + loading) ============ */
  function enhanceLogin(){
    /* no-op — login يفضل بشكله الأصلي، بس بالخط الجديد Readex Pro */
    return;
  }

  /* ============ SIDEBAR ============ */
  function enhanceSidebar(){
    var sb = document.getElementById('mainSidebar');
    if (!sb) return;

    // User card at top
    if (!sb.querySelector('.gz-user-card')) {
      try {
        var u = (typeof curU === 'function' ? curU() : null) || {};
        var name = u.name || u.username || 'المستخدم';
        var role = u.role || 'مسؤول النظام';
        var initial = name.trim().charAt(0) || 'م';
        var card = document.createElement('div');
        card.className = 'gz-user-card';
        card.innerHTML = ''+
          '<div class="gz-uc-avatar">'+initial+'</div>'+
          '<div class="gz-uc-info">'+
            '<div class="gz-uc-name">'+name+'</div>'+
            '<div class="gz-uc-role">'+role+'</div>'+
          '</div>'+
          '<button class="gz-uc-out" aria-label="تسجيل الخروج" title="تسجيل الخروج">⏻</button>';
        card.querySelector('.gz-uc-out').onclick = function(){
          if (confirm('تأكيد تسجيل الخروج؟')) {
            try { if (typeof logout === 'function') logout(); else location.reload(); } catch(e){ location.reload(); }
          }
        };
        var brand = sb.querySelector('.brand');
        if (brand) brand.parentNode.insertBefore(card, brand);
      } catch(e){}
    }

    // Keep the card's name/role in step with the signed-in user (writes only on change)
    try {
      var cu = (typeof curU === 'function' ? curU() : null);
      var cc = sb.querySelector('.gz-user-card');
      if (cu && cc) {
        var nm = String(cu.name || cu.username || '').trim();
        var rl = ''; try { rl = (typeof roleLabel === 'function') ? roleLabel(cu) : (cu.role || ''); } catch(e){ rl = cu.role || ''; }
        var key = nm + '|' + rl;
        if (nm && cc.getAttribute('data-gzu') !== key) {
          cc.setAttribute('data-gzu', key);
          var a = cc.querySelector('.gz-uc-avatar'), n = cc.querySelector('.gz-uc-name'), r = cc.querySelector('.gz-uc-role');
          if (a) a.textContent = nm.charAt(0);
          if (n) n.textContent = nm;
          if (r) r.textContent = rl;
        }
      }
    } catch(e){}

    // Favorites section
    if (!sb.querySelector('.gz-fav-section')) {
      var favs = LS.get('gzSidebarFavs', []);
      if (favs.length) {
        var sec = document.createElement('div');
        sec.className = 'gz-shortcut-section gz-fav-section';
        sec.innerHTML = '<div class="gz-shortcut-title">⭐ المفضلة</div>' +
          favs.slice(0,5).map(function(f){
            return '<div class="gz-shortcut-item" data-go="'+f.id+'"><span class="gz-si-ic">'+(f.ic||'•')+'</span><span class="gz-si-t">'+f.label+'</span></div>';
          }).join('');
        var nav = sb.querySelector('#nav');
        if (nav) nav.parentNode.insertBefore(sec, nav);
        sec.querySelectorAll('[data-go]').forEach(function(el){
          el.onclick = function(){ try { go(el.dataset.go); } catch(e){} };
        });
      }
    }

    // Recent section
    if (!sb.querySelector('.gz-recent-section')) {
      var recent = LS.get('gzSidebarRecent', []);
      if (recent.length) {
        var sec = document.createElement('div');
        sec.className = 'gz-shortcut-section gz-recent-section';
        sec.innerHTML = '<div class="gz-shortcut-title">🕒 آخر استخدام</div>' +
          recent.slice(0,3).map(function(r){
            return '<div class="gz-shortcut-item" data-go="'+r.id+'"><span class="gz-si-ic">'+(r.ic||'•')+'</span><span class="gz-si-t">'+r.label+'</span></div>';
          }).join('');
        var fav = sb.querySelector('.gz-fav-section');
        var nav = sb.querySelector('#nav');
        var insertRef = fav ? fav.nextSibling : (nav ? nav : null);
        if (insertRef) insertRef.parentNode.insertBefore(sec, insertRef);
      }
    }

    // Sync status at bottom
    if (!sb.querySelector('.gz-sync-status')) {
      var st = document.createElement('div');
      st.className = 'gz-sync-status ok';
      st.innerHTML = '<span class="dot"></span><span class="gz-ss-txt">✓ مُزامن</span>';
      sb.appendChild(st);
      // Toggle sync status periodically (one timer only, writes only on change)
      if (!window.__gzSyncIv) window.__gzSyncIv = setInterval(function(){
        var el = document.querySelector('#mainSidebar .gz-sync-status'); if (!el) return;
        var off = navigator.onLine === false, cls = off ? 'gz-sync-status err' : 'gz-sync-status ok';
        if (el.className === cls) return;
        el.className = cls;
        var tx = el.querySelector('.gz-ss-txt'); if (tx) tx.textContent = off ? '⚠ منقطع' : '✓ مُزامن';
      }, 5000);
    }
  }

  /* ============ APPS SCREEN ============ */
  function enhanceApps(){
    var apWrap = document.querySelector('.ap-wrap');
    if (!apWrap) return;

    // Record page as recent when navigation happens
    recordRecent();

    // Search bar
    if (!apWrap.querySelector('.gz-apps-search')) {
      var search = document.createElement('div');
      search.className = 'gz-apps-search';
      search.innerHTML = ''+
        '<span class="gz-s-ic">🔍</span>'+
        '<input type="search" placeholder="ابحث في التطبيقات..." aria-label="بحث التطبيقات">'+
        '<button class="gz-s-clear" aria-label="مسح">✕</button>';
      apWrap.insertBefore(search, apWrap.firstChild);
      var input = search.querySelector('input');
      var clear = search.querySelector('.gz-s-clear');
      input.addEventListener('input', function(){
        search.classList.toggle('has-text', !!input.value);
        filterTiles(input.value.trim().toLowerCase());
      });
      clear.onclick = function(){ input.value=''; input.dispatchEvent(new Event('input')); input.focus(); };
    }

    // Recent apps strip (if any)
    renderRecentStrip(apWrap);

    // Add favorite stars to all tiles
    apWrap.querySelectorAll('.ap-tile:not([data-gz-fav])').forEach(function(tile){
      tile.setAttribute('data-gz-fav', '1');
      var label = (tile.querySelector('.ap-t')||{}).textContent || '';
      var ic = (tile.querySelector('.ap-ic')||{}).textContent || '•';
      var id = label; // best-effort id
      var fav = document.createElement('button');
      fav.className = 'gz-fav';
      fav.setAttribute('aria-label', 'إضافة للمفضلة');
      fav.innerHTML = '⭐';
      fav.onclick = function(e){
        e.stopPropagation(); e.preventDefault();
        var favs = LS.get('gzSidebarFavs', []);
        var idx = favs.findIndex(function(f){ return f.label === label; });
        if (idx >= 0) {
          favs.splice(idx, 1);
          fav.classList.remove('on');
        } else {
          favs.unshift({ id: id, label: label, ic: ic });
          fav.classList.add('on');
        }
        LS.set('gzSidebarFavs', favs);
      };
      var isOn = (LS.get('gzSidebarFavs', [])||[]).some(function(f){ return f.label === label; });
      if (isOn) fav.classList.add('on');
      tile.appendChild(fav);
    });
  }

  function recordRecent(){
    var h2 = document.querySelector('#content > h2, #content h2:first-child');
    var cls = document.body.className || '';
    var pageMatch = cls.match(/page-([a-zA-Z0-9]+)/);
    if (!pageMatch || pageMatch[1] === 'dashboard' || pageMatch[1] === 'apps') return;
    var label = h2 ? (h2.textContent || '').trim().replace(/[‏‎]/g,'').slice(0,30) : pageMatch[1];
    if (!label) return;
    var recent = LS.get('gzSidebarRecent', []);
    if (recent[0] && recent[0].id === pageMatch[1] && recent[0].label === label) return;
    recent = recent.filter(function(r){ return r.id !== pageMatch[1]; });
    recent.unshift({ id: pageMatch[1], label: label, ic: '📄' });
    recent = recent.slice(0, 10);
    LS.set('gzSidebarRecent', recent);
  }

  function renderRecentStrip(apWrap){
    var existing = apWrap.querySelector('.gz-apps-section.gz-apps-recent-sec');
    if (existing) return;
    var recent = LS.get('gzSidebarRecent', []).slice(0, 8);
    if (!recent.length) return;
    var sec = document.createElement('div');
    sec.className = 'gz-apps-section gz-apps-recent-sec';
    sec.innerHTML = '<div class="gz-apps-section-title">🕒 استخدمتها مؤخرًا</div>'+
      '<div class="gz-apps-recent">'+recent.map(function(r){
        return '<div class="gz-rec-item" data-go="'+r.id+'"><span class="gz-rec-ic">'+(r.ic||'📄')+'</span><span class="gz-rec-nm">'+r.label+'</span></div>';
      }).join('')+'</div>';
    // Insert after search bar if present
    var search = apWrap.querySelector('.gz-apps-search');
    if (search) search.parentNode.insertBefore(sec, search.nextSibling);
    else apWrap.insertBefore(sec, apWrap.firstChild);
    sec.querySelectorAll('[data-go]').forEach(function(el){
      el.onclick = function(){ try { go(el.dataset.go); } catch(e){} };
    });
  }

  function filterTiles(q){
    document.querySelectorAll('.ap-wrap .ap-tile').forEach(function(t){
      var txt = ((t.querySelector('.ap-t')||{}).textContent || '').toLowerCase();
      t.style.display = (!q || txt.includes(q)) ? '' : 'none';
    });
    // show no-results message
    var wrap = document.querySelector('.ap-wrap');
    if (!wrap) return;
    var visible = wrap.querySelectorAll('.ap-tile:not([style*="display: none"])').length;
    var nr = wrap.querySelector('.gz-no-results');
    if (q && visible === 0) {
      if (!nr) {
        nr = document.createElement('div');
        nr.className = 'gz-no-results';
        nr.innerHTML = '<div class="gz-ic">🔍</div><div class="gz-t">لا توجد تطبيقات مطابقة</div>';
        wrap.appendChild(nr);
      }
    } else if (nr) {
      nr.remove();
    }
  }

  /* ============ Ticker ============ */
  function tick(){
    try { enhanceLogin(); } catch(e){}
    try { enhanceSidebar(); } catch(e){}
    try { enhanceApps(); } catch(e){}
  }
  var _gzUT = 0;
  var mo = new MutationObserver(function(){ if (_gzUT) return; _gzUT = setTimeout(function(){ _gzUT = 0; tick(); }, 300); });
  try { mo.observe(document.body, { childList:true, subtree:true }); } catch(e){}
  if (document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', tick);
  } else {
    tick();
  }
})();
