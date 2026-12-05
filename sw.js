/* UyumBirlik — service worker (npm run build sırasında vite.config.ts üretir; elle düzenleme).
   İlk açılışta uygulamanın TÜM dosyaları (3D motoru dahil) önbelleğe alınır; sonra internet olmadan çalışır.
   Yeni sürüm yüklenince beklemede kalır; uygulama "Yeni sürüm hazır" sorar, onaylanınca devreye girer. */
const VERSION = '524d22583e96';
const CACHE = 'koreo-' + VERSION;
const ASSETS = [
 "./",
 "./assets/acilis-DX0mdPtx.mp3",
 "./assets/engine-D66QYfEi.js",
 "./assets/hazir-D1TNWP3-.mp3",
 "./assets/index-Di62duEm.js",
 "./assets/index-vLRGBCit.css",
 "./assets/inter-latin-400-normal-C38fXH4l.woff2",
 "./assets/inter-latin-500-normal-Cerq10X2.woff2",
 "./assets/inter-latin-ext-400-normal-C1nco2VV.woff2",
 "./assets/inter-latin-ext-500-normal-CV4jyFjo.woff2",
 "./assets/kayit-B8JN5hgy.mp3",
 "./assets/space-grotesk-latin-400-normal-CJ-V5oYT.woff2",
 "./assets/space-grotesk-latin-500-normal-lFbtlQH6.woff2",
 "./assets/space-grotesk-latin-700-normal-RjhwGPKo.woff2",
 "./assets/space-grotesk-latin-ext-400-normal-CfP_5XZW.woff2",
 "./assets/space-grotesk-latin-ext-500-normal-DUe3BAxM.woff2",
 "./assets/space-grotesk-latin-ext-700-normal-BQnZhY3m.woff2",
 "./assets/video_hazir-D39RqUmx.mp3",
 "./assets/worker-1ejKd6D1.js",
 "./favicon.ico",
 "./icons/apple-touch-icon.png",
 "./icons/favicon.ico",
 "./icons/favicon.svg",
 "./icons/icon-192.png",
 "./icons/icon-512.png",
 "./icons/icon-maskable-512.png",
 "./index.html",
 "./manifest.webmanifest"
];
/* Medyadan sahneleme modelleri (media/, models/): büyük oldukları için kurulumda değil ilk kullanımda indirilir;
   sürüm güncellemelerinde silinmeyen ayrı önbellekte tutulur (sonra internetsiz çalışır). */
const MEDIA = 'koreo-medya-1';
// eski adlı medya önbellekleri: içerikleri yenisine kopyalanır (modeller yeniden indirilmez), sonra silinir
const ESKI_MEDIA = ['udaymedia-1', 'uyummedia-1'];
const isMedia = u => /\/(media|models)\//.test(u.pathname);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches
      .keys()
      .then(async ks => {
        // eski medya önbelleğini yenisine kopyala (indirilmiş modeller internetsiz kullanılmaya devam etsin)
        const yeni = await caches.open(MEDIA);
        for (const ad of ESKI_MEDIA.filter(k => ks.includes(k))) {
          const c = await caches.open(ad);
          for (const r of await c.keys()) if (!(await yeni.match(r))) { const m = await c.match(r); if (m) await yeni.put(r, m); }
          await caches.delete(ad);
        }
        // eski sürümlerin uygulama önbellekleri (adlar: 'koreo-<sürüm>', eski 'uyum-<sürüm>', 'uday-<sürüm>') silinir
        await Promise.all(ks.filter(k => k !== CACHE && k !== MEDIA && /^(koreo|uyum|uday)-/.test(k)).map(k => caches.delete(k)));
      })
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('message', e => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // sayfa açılışı: önbellekteki uygulama (internet yokken de)
  if (req.mode === 'navigate') {
    e.respondWith(
      caches.open(CACHE).then(c => c.match('./index.html').then(m => m || fetch(req))),
    );
    return;
  }
  if (isMedia(url)) {
    e.respondWith(
      caches.open(MEDIA).then(c =>
        c.match(req, { ignoreSearch: true }).then(
          m =>
            m ||
            fetch(req).then(r => {
              if (r && r.ok && r.type === 'basic') c.put(req, r.clone());
              return r;
            }),
        ),
      ),
    );
    return;
  }
  // diğer dosyalar: önce önbellek, yoksa ağ (ağdan gelen başarılı yanıt önbelleğe eklenir)
  e.respondWith(
    caches.open(CACHE).then(c =>
      c.match(req, { ignoreSearch: true }).then(
        m =>
          m ||
          fetch(req).then(r => {
            if (r && r.ok && r.type === 'basic') c.put(req, r.clone());
            return r;
          }),
      ),
    ),
  );
});
