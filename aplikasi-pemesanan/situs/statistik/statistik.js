(() => {
  const $ = (id) => document.getElementById(id), KOTA = { grogot: 'Grogot', balikpapan: 'Balikpapan', samarinda: 'Samarinda', penajam: 'Penajam', batukajang: 'Batu Kajang', banjarmasin: 'Banjarmasin' };
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'], BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const KOSONG = { orang: 0, web: 0, app: 0, cari: 0, pesan: 0, chat: 0, game: 0, rute: {}, dari: {}, jam: {} };
  let data = null, rentang = 7, dipilih = -1;
  const el = (n, isi, kelas) => { const e = document.createElement(n); if (isi != null) e.textContent = isi; if (kelas) e.className = kelas; return e; };
  const wita = () => new Date(Date.now() + 288e5), kunci = (mundur) => new Date(wita().getTime() - mundur * 864e5).toISOString().slice(0, 10);
  const tgl = (k, hari) => { const d = new Date(k + 'T00:00:00Z'); return (hari ? HARI[d.getUTCDay()] + ', ' : '') + d.getUTCDate() + ' ' + BULAN[d.getUTCMonth()]; };
  const dua = (n) => String(n).padStart(2, '0'), titik = (n) => n.toLocaleString('id-ID');
  const ambil = (k) => data.hari[k] || KOSONG;
  const jumlah = (H) => { const o = { rute: {}, dari: {}, jam: {} }; for (const a of ['orang', 'app', 'cari', 'pesan', 'chat', 'game']) o[a] = H.reduce((n, h) => n + h[a], 0); for (const a of ['rute', 'dari', 'jam']) H.forEach((h) => Object.entries(h[a]).forEach(([k, n]) => { o[a][k] = (o[a][k] || 0) + n; })); return o; };
  const daftar = (id, D, kosong, maks) => { const m = maks || Math.max(1, ...D.map((d) => d[1])); $(id).replaceChildren(...(D.length ? D.map(([n, v]) => { const li = el('li'), b = el('div', null, 'brs'), j = el('div', null, 'jalur'), i = el('i'); b.append(el('span', n), el('b', titik(v))); i.style.width = v / m * 100 + '%'; j.append(i); li.append(b, j); return li; }) : [el('li', kosong, 'kosong')])); };
  const urut = (o) => Object.entries(o).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));

  function grafik(T) {
    const puncak = Math.max(...T.map((t) => t.n)), naik = [1, 2, 3, 4, 5].flatMap((a) => [1, 10, 100, 1e3, 1e4, 1e5].map((b) => a * b)).sort((a, b) => a - b), langkah = naik.find((a) => a * 2 >= puncak) || puncak, atas = langkah * 2;
    const kotak = el('div', null, 'batang'), skala = [0, 1, 2].map((i) => { const s = el('div', null, 'skala'); s.style.bottom = `calc(26px + (100% - 26px) * ${i / 2})`; if (i) s.append(el('i', titik(langkah * i))); return s; });
    if (dipilih < 0 || dipilih >= T.length) dipilih = T.reduce((b, t, i) => (t.n > T[b].n ? i : b), 0);
    const baca = () => { [...kotak.children].forEach((b, i) => b.setAttribute('aria-current', i === dipilih)); $('baca').textContent = puncak ? T[dipilih].nama + ': ' + titik(T[dipilih].n) + ' orang' : ''; };
    T.forEach((t, i) => { const b = el('button'); b.style.setProperty('--t', t.n / atas * 100 + '%'); b.setAttribute('aria-label', t.nama + ', ' + t.n + ' orang'); if (t.label) b.append(el('small', t.label)); const pilih = () => { dipilih = i; baca(); }; b.onclick = b.onfocus = pilih; b.onpointerenter = (e) => { if (e.pointerType === 'mouse') pilih(); }; kotak.append(b); });
    $('grafik').replaceChildren(...skala, kotak); baca();
  }

  function tampil() {
    document.querySelectorAll('.pilih button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.r === rentang));
    if (!data) return;
    const K = Array.from({ length: rentang }, (_, i) => kunci(rentang - 1 - i)), J = jumlah(K.map(ambil)), pertama = Object.keys(data.hari).sort()[0];
    $('orang').textContent = titik(J.orang);
    const lalu = Array.from({ length: rentang }, (_, i) => kunci(rentang + i)), L = jumlah(lalu.map(ambil)).orang, b = J.orang - L, nama = rentang === 1 ? 'kemarin' : rentang + ' hari sebelumnya';
    $('beda').textContent = !J.orang ? 'Belum ada yang mampir.' : K[0] < pertama ? 'Dihitung sejak ' + tgl(pertama) + '.' : lalu[lalu.length - 1] < pertama ? '' : b ? titik(Math.abs(b)) + (b > 0 ? ' lebih banyak dari ' : ' lebih sedikit dari ') + nama + (rentang === 1 ? ' seharian.' : '.') : 'Sama dengan ' + nama + '.';
    grafik(rentang === 1 ? Array.from({ length: 24 }, (_, j) => ({ n: J.jam[j] || 0, nama: 'Jam ' + dua(j) + '.00', label: j % 6 ? '' : dua(j) + '.00' }))
      : K.map((k, i) => ({ n: ambil(k).orang, nama: tgl(k, true), label: rentang === 7 ? HARI[new Date(k + 'T00:00:00Z').getUTCDay()].slice(0, 3) : (rentang - 1 - i) % 7 || i < 1 ? '' : tgl(k) })));
    const jam = urut(J.jam)[0]; if (rentang > 1 && jam && J.orang > 4) $('beda').textContent += ' Paling ramai jam ' + dua(jam[0]) + '.00.';
    daftar('tahap', [['Mampir', J.orang], ['Buka aplikasi', J.app], ['Lihat jadwal', J.cari], ['Kirim pesanan ke WhatsApp', J.pesan]], '', Math.max(1, J.orang));
    daftar('rute', urut(J.rute).slice(0, 6).map(([r, n]) => [r.split('-').map((k) => KOTA[k] || k).join(' ke '), n]), 'Belum ada rute yang dibuka.');
    const D = urut(J.dari), sisa = D.slice(6).reduce((n, d) => n + d[1], 0); daftar('dari', D.slice(0, 6).concat(sisa ? [['Lainnya', sisa]] : []), 'Belum ada pengunjung.');
    $('chat').textContent = titik(J.chat); $('game').textContent = titik(J.game);
    const kepala = el('tr'); ['Tanggal', 'Mampir', 'Aplikasi', 'Jadwal', 'Pesan', 'Chat', 'Game'].forEach((t) => kepala.append(el('th', t)));
    $('tabel').replaceChildren(kepala, ...K.slice().reverse().map((k) => { const h = ambil(k), r = el('tr'); [tgl(k), h.orang, h.app, h.cari, h.pesan, h.chat, h.game].forEach((x) => r.append(el('td', x))); return r; }));
    const w = new Date(data.dibuat * 1000 + 288e5), telat = Date.now() / 1000 - data.dibuat > 1500;
    $('kaki').textContent = 'Diperbarui ' + dua(w.getUTCHours()) + '.' + dua(w.getUTCMinutes()) + ' WITA. Orang yang datang di dua hari dihitung dua kali.';
    awas(telat ? 'Angkanya berhenti diperbarui sejak ' + tgl(w.toISOString().slice(0, 10)) + ' jam ' + dua(w.getUTCHours()) + '.' + dua(w.getUTCMinutes()) + '. Jalankan lagi pemasangnya di server.' : '');
  }
  const awas = (t) => { $('awas').textContent = t; $('awas').hidden = !t; };
  const muat = () => fetch('data.json', { cache: 'no-store' }).then((r) => { if (!r.ok) throw 0; return r.json(); }).then((d) => { data = d; tampil(); }).catch(() => awas(data ? 'Angka terbaru belum bisa diambil. Cek internetmu.' : 'Penghitungnya belum dipasang di server.'));

  document.querySelectorAll('.pilih button').forEach((b) => { b.onclick = () => { rentang = +b.dataset.r; dipilih = -1; tampil(); }; });
  const saya = $('saya'), nyala = () => { try { return localStorage.getItem('paser-express-saya') === '1'; } catch (e) { return false; } }, tandai = () => saya.setAttribute('aria-checked', nyala());
  saya.onclick = () => { try { nyala() ? localStorage.removeItem('paser-express-saya') : localStorage.setItem('paser-express-saya', '1'); } catch (e) { /* mode privat */ } tandai(); };
  tandai(); tampil(); muat(); setInterval(muat, 3e5); document.addEventListener('visibilitychange', () => { if (!document.hidden) muat(); });
})();
