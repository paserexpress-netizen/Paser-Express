/* Penyambung Finance ke penyimpan di server sendiri. Bentuknya sama dengan penyimpanan yang dipakai versi online (doc, collection, onSnapshot, set, update). */
export function awan(alamat = 'api/', ditolak) {
  const G = {}, L = []; let v = -1, lahir = '', pernah = false, jalan = null, jeda;
  const salin = (x) => JSON.parse(JSON.stringify(x)), pasti = { fromCache: false };
  const potret = (id, d) => ({ id, exists: !!d, data: () => d && salin(d.isi), metadata: pasti });
  const kabari = (q) => q.f(q.kumpulan ? { docs: Object.keys(G).filter((k) => k.startsWith(q.p + '/')).map((k) => potret(k.slice(q.p.length + 1), G[k])), metadata: pasti } : potret(q.p.split('/').pop(), G[q.p]));
  const sebar = (J) => L.slice().forEach((q) => { if (!J || J.some((j) => (q.kumpulan ? j.startsWith(q.p + '/') : j === q.p))) kabari(q); });
  const gagal = async (r) => { let k = ''; try { k = (await r.json()).kode; } catch (e) { /* bukan dari penyimpan */ } return { code: k || (r.status === 401 || r.status === 403 ? 'login' : 'unavailable') }; };
  /* berkas yang lebih lama dari yang sudah dipegang tidak pernah menimpa */
  const terima = (D) => D.filter((d) => !G[d.jalur] || G[d.jalur].v < d.v).map((d) => { G[d.jalur] = { isi: d.isi, v: d.v }; return d.jalur; });
  const ambil = () => jalan || (jalan = (async () => {
    try {
      const r = await fetch(alamat + 'data?v=' + v + '&lahir=' + lahir, { cache: 'no-store' });
      if (r.status === 401 && ditolak) ditolak();
      if (!r.ok) throw await gagal(r);
      const d = await r.json(); let J;
      if (d.lahir !== lahir) { Object.keys(G).forEach((k) => { delete G[k]; }); lahir = d.lahir; J = null; terima(d.dok); } else J = terima(d.dok);
      v = d.v;
      if (!pernah || !J) { pernah = true; sebar(); } else if (J.length) sebar(J);
    } catch (e) { /* sambungan putus: dicoba lagi pada putaran berikutnya */ } finally { jalan = null; }
  })());
  const putar = () => { clearTimeout(jeda); if (!document.hidden) ambil().then(() => { clearTimeout(jeda); jeda = setTimeout(putar, pernah ? 5000 : 2000); }); };
  document.addEventListener('visibilitychange', putar); addEventListener('online', putar); putar();
  /* hapus = pengenal baris yang sengaja dihapus; tanpa itu server mengabaikan baris yang dikosongkan */
  const tulis = async (jenis, jalur, isi, hapus) => {
    let r; const b = JSON.stringify({ jalur, jenis, isi, hapus });
    try { r = await fetch(alamat + 'tulis', { method: 'POST', cache: 'no-store', keepalive: b.length < 6e4, headers: { 'Content-Type': 'application/json', 'X-Finance': '1' }, body: b }); } catch (e) { throw { code: 'unavailable' }; }
    if (!r.ok) throw await gagal(r);
    const d = await r.json(); if (terima([{ jalur, isi: d.isi, v: d.v }]).length) setTimeout(() => sebar([jalur]), 0);
  };
  const dengar = (p, kumpulan) => (f) => { const q = { p, f, kumpulan }; L.push(q); if (pernah) setTimeout(() => kabari(q), 0); return () => { const i = L.indexOf(q); if (i >= 0) L.splice(i, 1); }; };
  return { doc: (p) => ({ onSnapshot: dengar(p, false), set: (d) => tulis('set', p, d), update: (d, hapus) => tulis('update', p, d, hapus) }), collection: (p) => ({ onSnapshot: dengar(p, true) }) };
}
