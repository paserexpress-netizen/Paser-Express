/* Service worker: membuat website bisa dibuka cepat & tetap tampil saat sinyal lemah.
   Naikkan angka VERSI setiap kali jadwal/harga/desain diubah. */
const VERSI = "paser-v1";
const FILE = [
  "./", "index.html", "css/style.css", "js/data.js", "js/app.js",
  "manifest.webmanifest", "img/icon.svg", "img/icon-192.png", "img/icon-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSI).then((c) => c.addAll(FILE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSI).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Coba internet dulu (supaya jadwal selalu terbaru), kalau gagal pakai cache */
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const salin = res.clone();
        caches.open(VERSI).then((c) => c.put(e.request, salin));
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match("index.html")))
  );
});
