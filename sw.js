// IRON GATE — Service Worker (PWA + Push Notifications)
// نسخة كاملة تجمع الـcaching وإشعارات الـpush في ملف واحد

const CACHE = (function(){ try{ var v = new URL(self.location.href).searchParams.get('v'); return 'irongate-' + (v || 'v5'); }catch(_){ return 'irongate-v5'; } })();  // v5: اسم الكاش بيتغيّر من ?v= في رابط الـsw (fallback irongate-v5)  // v4: لوجو الشركة + زرارين في الإشعار + الإشعار الجديد يحل مكان القديم ويرن. v3: إصلاح الإشعارات اللي كانت بتمسح بعضها + الدوس على الإشعار يفتح المستند
const SHELL = ['./', './index.html', './manifest.json', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && (/^irongate-/.test(k) || /^iron-gate-/.test(k))).map(k => caches.delete(k))))  // v5: بيمسح كاشات التطبيق بس — ig-pending-v1 مش بيتلمس
      .then(() => self.clients.claim())
  );
});


// stage1 helpers
var _HASHED = /\/(js\/\d{3}-[0-9a-f]{8}\.js|assets\/[a-z0-9-]+-[0-9a-f]{8}\.webp)$/;
function _isHashed(href, scope){ return href.indexOf(scope) === 0 && _HASHED.test(href.slice(scope.length - 1)) && href.slice(scope.length).indexOf('/') === href.slice(scope.length).lastIndexOf('/'); }
function _prune(res, scope){
  return res.text().then(function(html){
    var keep = {}; var re = /(js\/\d{3}-[0-9a-f]{8}\.js|assets\/[a-z0-9-]+-[0-9a-f]{8}\.webp)/g, m;
    while ((m = re.exec(html))) keep[scope + m[1]] = 1;
    if (!Object.keys(keep).length) return;
    return caches.open(CACHE).then(function(c){ return c.keys().then(function(ks){
      return Promise.all(ks.filter(function(k){ return _isHashed(k.url, scope) && !keep[k.url]; }).map(function(k){ return c.delete(k); }));
    }); });
  }).catch(function(){});
}

// network-first: always try the latest version, fall back to cache when offline
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // v5: index.html و './' (وأي تنقّل) بيتجابوا بـcache:'reload' عشان كاش المتصفح مايخدمش نسخة قديمة
  var _u = new URL(req.url);
  var _isDoc = req.mode === 'navigate' || /\/$/.test(_u.pathname) || /\/index\.html?$/i.test(_u.pathname);
  // stage1: ملفات js/ و assets/ اسمها فيه بصمة محتواها، فلو اتحفظت مرة مش بتتغير: بتتفتح من الجهاز على طول من غير ما تسأل السيرفر
  var _scope = self.registration.scope;
  if (_isHashed(_u.href, _scope)) {
    e.respondWith(caches.match(req).then(function(hit){
      return hit || fetch(req).then(function(res){
        if (res && res.ok && res.type === 'basic') { var cp = res.clone(); caches.open(CACHE).then(function(c){ return c.put(req, cp); }).catch(function(){}); }
        return res;
      });
    }));
    return;
  }
  if (_isDoc) {
    // بعد ما الصفحة الجديدة توصل: امسح نسخ js/assets القديمة اللي الصفحة دي مابقتش بتستخدمها
    e.respondWith(fetch(new Request(req.url, { cache: 'reload' })).then(function(res){
      if (res && res.ok && res.type === 'basic') {
        var copy = res.clone(), scan = res.clone();
        caches.open(CACHE).then(function(c){ return c.put(req, copy); }).catch(function(){});
        e.waitUntil(_prune(scan, _scope));
      }
      return res;
    }).catch(function(){ return caches.match(req).then(function(r){ return r || caches.match('./index.html'); }); }));
    return;
  }
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
  );
});

// ============================================================
// 🔔 Push Notifications
// ============================================================

// الصفحة اللي المفروض تتفتح بعد ما التطبيق يحمّل (لو التطبيق كان مقفول وقت الدوس على الإشعار)
var PENDING_CACHE = 'ig-pending-v1';
var PENDING_KEY = './__ig_pending_page';
function setPendingPage(page) {
  return caches.open(PENDING_CACHE).then(function (c) {
    return c.put(PENDING_KEY, new Response(JSON.stringify({ page: page, at: Date.now() })));
  }).catch(function () {});
}
function takePendingPage() {
  return caches.open(PENDING_CACHE).then(function (c) {
    return c.match(PENDING_KEY).then(function (r) {
      if (!r) return null;
      return r.json().then(function (o) {
        return c.delete(PENDING_KEY).then(function () {
          // صالحة دقيقتين بس عشان متفتحش صفحة قديمة بعدين
          return o && o.page && Date.now() - (+o.at || 0) < 120000 ? o.page : null;
        });
      });
    });
  }).catch(function () { return null; });
}

self.addEventListener('push', function (event) {
  var d = {};
  try { d = event.data ? event.data.json() : {}; }
  catch (_) { d = { body: event.data ? event.data.text() : '' }; }
  var title = d.title || 'IRON GATE';
  // كل إشعار ليه tag خاص بيه لو السيرفر مبعتش tag، وإلا الإشعارات بتمسح بعضها ويفضل واحد بس
  // لو السيرفر بعت tag ثابت (زي ملخص المتأخرات)، الجديد بيحل مكان القديم
  var hasTag = !!d.tag;
  var tag = d.tag || ('ig-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7));
  var opts = {
    body: d.body || '',
    icon: (typeof d.icon === 'string' && /^https:\/\//.test(d.icon)) ? d.icon : './icons/icon-192.png',
    badge: './icons/icon-192.png',
    tag: tag,
    renotify: hasTag && d.renotify === true,
    dir: 'rtl',
    lang: 'ar',
    data: { url: d.url || './', page: typeof d.page === 'string' ? d.page : '' }
  };
  if (Array.isArray(d.actions)) {
    opts.actions = d.actions.filter(function (a) {
      return a && typeof a.action === 'string' && typeof a.title === 'string';
    }).slice(0, 2).map(function (a) { return { action: a.action, title: a.title }; });
  }
  event.waitUntil(
    self.registration.showNotification(title, opts).catch(function () {
      // لو اللوجو ما اتحملش لأي سبب، نعرض الإشعار بالأيقونة العادية
      opts.icon = './icons/icon-192.png';
      return self.registration.showNotification(title, opts);
    })
  );
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  // زرار «بعدين»: يقفل الإشعار بس، والملخص الجاي هيفكّرك تاني
  if (event.action === 'later') return;
  var data = event.notification.data || {};
  var page = data.page || '';
  var url = data.url || './';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if ('focus' in c) {
          return c.focus().then(function (cl) {
            if (!cl) return;
            if (page) {
              try { cl.postMessage({ type: 'IG_OPEN_PAGE', page: page }); } catch (e) {}
              return;
            }
            if (url && url !== './' && 'navigate' in cl) {
              return cl.navigate(url).catch(function () {
                try { cl.postMessage({ type: 'ig-open-url', url: url }); } catch (e) {}
              });
            }
            try { cl.postMessage({ type: 'ig-open-url', url: url }); } catch (e) {}
          });
        }
      }
      // التطبيق مقفول: نفتحه، ولما يحمّل ويبعت IG_APP_URL نفتح الصفحة المطلوبة
      return (page ? setPendingPage(page) : Promise.resolve()).then(function () {
        return self.clients.openWindow(page ? './index.html' : url);
      });
    })
  );
});

// التطبيق بيبعت IG_APP_URL أول ما يحمّل: لو فيه صفحة مستنية من إشعار، نفتحها
self.addEventListener('message', function (event) {
  var m = event.data || {};
  if (m.type !== 'IG_APP_URL' || !event.source) return;
  var src = event.source;
  event.waitUntil(takePendingPage().then(function (page) {
    if (!page) return;
    var send = function () { try { src.postMessage({ type: 'IG_OPEN_PAGE', page: page }); } catch (e) {} };
    send();
    // مرة كمان بعد ما الدخول والبيانات يخلصوا تحميل
    return new Promise(function (r) { setTimeout(function () { send(); r(); }, 6000); });
  }));
});
