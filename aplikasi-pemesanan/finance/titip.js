/* Titipan sementara di HP itu sendiri (IndexedDB): foto yang belum selesai dikirim atau disimpan tetap ada kalau halamannya
   termuat ulang. Tidak dikirim ke mana pun. Tiap akun punya ruangnya sendiri. Isinya bertahan sampai disimpan, dibuang sendiri, atau akunnya keluar.
   Foto disimpan sebagai angka mentah, bukan Blob, karena beberapa browser kehilangan isi Blob setelah catatannya dihapus. */
/* tetap: browser diminta tidak membuangnya sendiri saat memori HP menipis */
let tetap = false, gudang = null, antre = Promise.resolve();
const buka = () => (gudang = gudang || new Promise((ya, tidak) => { const q = indexedDB.open('paser-titip', 1); q.onupgradeneeded = () => q.result.createObjectStore('isi'); q.onsuccess = () => { q.result.onversionchange = () => { q.result.close(); gudang = null; }; ya(q.result); }; q.onerror = () => { gudang = null; tidak(q.error); }; }));
const kerja = async (cara, f) => { const d = await buka(); return new Promise((ya, tidak) => { const t = d.transaction('isi', cara), q = f(t.objectStore('isi')); t.oncomplete = () => ya(q && q.result); t.onerror = t.onabort = () => tidak(t.error || Error('titip')); }); };
/* berurutan, jadi hapus tidak pernah mendahului simpan yang dipanggil lebih dulu */
const giliran = (f) => { const p = antre.then(f); antre = p.catch(() => {}); return p; };
const rentang = (r) => IDBKeyRange.bound(r + '|', r + '|\uffff');
export function titip(ruang) {
  const k = (n) => ruang + '|' + n;
  return {
    /* benar kalau betul-betul tersimpan; mode privat atau memori penuh cukup dianggap tidak ada titipan */
    simpan: (n, v, umur = Infinity) => giliran(async () => { const b = v instanceof Blob ? { jenis: v.type, bit: await v.arrayBuffer() } : { v }; if (!tetap && navigator.storage && navigator.storage.persist) { tetap = true; navigator.storage.persist().catch(() => {}); } await kerja('readwrite', (g) => g.put(Object.assign(b, { sampai: Date.now() + umur }), k(n))); return true; }).catch(() => false),
    baca: (n) => giliran(() => kerja('readonly', (g) => g.get(k(n)))).then((x) => (!x || x.sampai < Date.now() ? null : x.bit ? new Blob([x.bit], { type: x.jenis }) : x.v)).catch(() => null),
    hapus: (n) => giliran(() => kerja('readwrite', (g) => g.delete(n.endsWith('*') ? IDBKeyRange.bound(k(n.slice(0, -1)), k(n.slice(0, -1)) + '\uffff') : k(n)))).catch(() => {}),
    nama: () => giliran(() => kerja('readonly', (g) => g.getAllKeys(rentang(ruang)))).then((L) => L.map((x) => x.slice(ruang.length + 1))).catch(() => []),
    kosongkan: () => giliran(() => kerja('readwrite', (g) => g.delete(rentang(ruang)))).catch(() => {}),
    /* yang sudah lewat waktunya dibuang, milik akun mana pun di HP ini */
    rapikan: () => giliran(() => kerja('readwrite', (g) => { const q = g.openCursor(); q.onsuccess = () => { const c = q.result; if (!c) return; if (c.value.sampai < Date.now()) c.delete(); c.continue(); }; })).catch(() => {})
  };
}
