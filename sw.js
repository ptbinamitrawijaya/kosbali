// Service worker dasar: menyimpan file aplikasi agar bisa dibuka cepat dan dipasang di layar utama.
// Data tidak pernah disimpan di cache: permintaan ke server (Apps Script) selalu langsung ke jaringan.
const CACHE = 'kos-app-v1';
const FILE_APP = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', e => {
  // Simpan satu per satu: file yang belum ada (misalnya ikon) dilewati, tidak membatalkan pemasangan
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(FILE_APP.map(f => c.add(f).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Hanya file dari situs ini yang disimpan di cache. Permintaan lain (Apps Script, CDN, Drive) langsung ke jaringan.
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.ok) {
          const salin = res.clone();
          caches.open(CACHE).then(c => c.put(req, salin));
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
