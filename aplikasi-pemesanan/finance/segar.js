/* Halaman yang masih terbuka dari versi sebelumnya memuat ulang sendiri setelah versi baru dipasang di server.
   Server menyebut versinya di setiap jawaban. Yang pertama terdengar = versi halaman ini; kalau berubah, halaman ini sudah lama.
   Muat ulang hanya saat aman: tidak ada isian, kiriman, atau kamera yang sedang jalan, dan layarnya sedang tidak disentuh. Selain itu cukup ajakan di layar. */
export function segar(diam = 20000) {
  const asli = window.fetch.bind(window); let punya = '', lama = false, kirim = 0, sentuh = Date.now(), pita = null;
  const isian = (e) => /^(TEXTAREA|SELECT)$/.test(e.tagName) || (e.tagName === 'INPUT' && !/^(button|submit|checkbox|radio|file|range)$/.test(e.type));
  const aman = () => {
    const a = document.activeElement;
    if (kirim || (a && isian(a)) || [...document.querySelectorAll('video')].some((v) => v.srcObject)) return false;
    if (window.PASER_AMAN) return window.PASER_AMAN();
    return ![...document.querySelectorAll('input,textarea')].some((e) => isian(e) && e.value && e.value !== e.defaultValue);
  };
  const muat = () => { try { sessionStorage.setItem('paser-segar', Date.now()); } catch (e) { /* mode privat */ } location.reload(); };
  const baruSaja = () => { try { return Date.now() - sessionStorage.getItem('paser-segar') < 120000; } catch (e) { return false; } };
  const coba = () => { if (lama && !baruSaja() && (document.hidden || Date.now() - sentuh > diam) && aman()) muat(); };
  const ajak = () => {
    if (pita || !document.body) return; pita = document.createElement('button'); pita.type = 'button'; pita.id = 'versi-baru'; pita.textContent = 'Ada versi baru. Ketuk untuk memuat ulang';
    pita.style.cssText = 'position:fixed;z-index:9999;left:50%;transform:translateX(-50%);bottom:calc(96px + env(safe-area-inset-bottom));width:min(360px,calc(100% - 32px));min-height:48px;padding:8px 16px;border:0;border-radius:18px;background:#FFC53D;color:#0B2A5B;font:800 14px/1.3 Montserrat,sans-serif;box-shadow:0 8px 24px rgba(11,42,91,.3);cursor:pointer';
    pita.addEventListener('click', () => { if (aman() || confirm('Masih ada isian atau kiriman yang belum selesai. Tetap muat ulang?')) muat(); }); document.body.append(pita);
  };
  window.fetch = async (u, o) => {
    const tulis = !!(o && o.method && o.method !== 'GET'); if (tulis) kirim++;
    try {
      const r = await asli(u, o), v = r.headers.get('X-Versi');
      if (v) { if (!punya) punya = v; else if (v !== punya && !lama) { lama = true; setInterval(coba, 2000); setTimeout(() => { ajak(); coba(); }, 0); } }
      return r;
    } finally { if (tulis) kirim--; }
  };
  ['pointerdown', 'keydown', 'scroll'].forEach((k) => addEventListener(k, () => { sentuh = Date.now(); }, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', coba);
}
