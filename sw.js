/* U/L Split — عامل الخدمة: يخلي التطبيق يفتح بدون إنترنت */
const CACHE = 'ulsplit-v1';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;                    // لا نتدخل في إرسال البيانات
  if (req.url.includes('script.google.com')) return;   // المزامنة تمر مباشرة

  // الملفات الأساسية: من الشبكة أولًا ثم الكاش، عشان التحديثات توصلك
  if (req.mode === 'navigate' || CORE.some(p => req.url.endsWith(p.replace('./', '')))) {
    e.respondWith(
      fetch(req).then(r => {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
        return r;
      }).catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
    );
    return;
  }

  // الخطوط وغيرها: من الكاش أولًا
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok && (req.url.includes('fonts.g'))) {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      return r;
    }).catch(() => hit))
  );
});
