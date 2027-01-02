/* Mesin game "Antar Penumpang": jalan tiga jalur dilihat dari atas, digambar di kanvas. Dipasang ke Main.dc.html lewat penanda GAME.
   c = kanvas, G = alamat gambar, o = { ubah(keadaan), selesai(skor), bunyi(nama, i), tenang } */
const GAME = (c, G, o) => {
  const x = c.getContext('2d'), I = {}, KOTA = ['Kuaro', 'Long Ikis', 'Long Kali', 'Babulu', 'Penajam', 'Balikpapan', 'Samarinda', 'Tanah Grogot'], MUAT = 6, PANJANG = 2100;
  Object.keys(G).forEach((k) => { I[k] = new Image(); I[k].src = G[k]; });
  let W = 390, H = 700, u = 1, raf = 0, lalu = 0, z = null, tarik = null;
  const acak = (n) => Math.floor(Math.random() * n), jalan = () => Math.min(W * .62, 290 * u), lebar = () => jalan() / 3, tengah = (l) => W / 2 + (l - 1) * lebar(), yMobil = () => H * .74;
  const ukur = () => { const r = c.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); if (!r.width) return; W = r.width; H = r.height; u = W / 390; c.width = Math.round(W * d); c.height = Math.round(H * d); x.setTransform(d, 0, 0, d, 0, 0); if (!raf) gambar(); };
  const baru = () => { z = { main: false, jarak: 0, lajur: 1, x: 1, isi: [], skor: 0, nyawa: 3, kota: 0, gerbang: PANJANG, baris: 520, hias: -500, benda: [], hiasan: [], kabar: [], kebal: 0, guncang: 0, waktu: 0 }; hiasi(); };
  const lapor = () => o.ubah({ skor: z.skor, isi: z.isi.slice(), nyawa: z.nyawa, tuju: KOTA[z.kota % 8] });
  /* antara Penajam dan Balikpapan jalannya jembatan: kiri dan kanan laut, jadi tidak ada yang menunggu di sana */
  const laut = (d) => { const n = Math.floor(d / PANJANG); return n % 8 === 5 && d % PANJANG > 260 && d % PANJANG < PANJANG - 260; };
  const kabari = (t, warna) => z.kabar.push({ t, warna, umur: 0 });
  function hiasi() { while (z.hias < z.jarak + 1500) { [0, 1].forEach((s) => { if (!laut(z.hias)) z.hiasan.push({ d: z.hias + acak(70), s, g: ['pohon', 'sawit', 'rumah', 'pohon', 'sawit'][acak(5)] }); }); z.hias += 175; } }
  function tebar() {
    while (z.baris < z.jarak + 1500) {
      const d = z.baris, sela = Math.max(250, 190 + z.kota * 14), dekat = d % PANJANG < 170 || d % PANJANG > PANJANG - 170;
      if (!dekat) {
        const bebas = acak(3), dua = z.kota > 0 && Math.random() < Math.min(.6, .25 + z.kota * .06), L = [0, 1, 2].filter((l) => l !== bebas), P = dua ? L : [L[acak(2)]];
        P.forEach((l) => z.benda.push({ j: ['lubang', 'kerucut'][acak(2)], d, l }));
      }
      const t = d + sela / 2;
      if (!laut(t) && t % PANJANG > 120 && t % PANJANG < PANJANG - 120 && Math.random() < .85) z.benda.push({ j: 'orang', d: t, l: acak(2) * 2, n: 1 + acak(6) });
      z.baris += sela;
    }
  }
  function maju(dt) {
    const v = Math.min(520, 250 + z.kota * 20);
    z.waktu += dt; z.jarak += v * dt; z.x += (z.lajur - z.x) * Math.min(1, dt * 13); z.kebal = Math.max(0, z.kebal - dt); z.guncang = Math.max(0, z.guncang - dt);
    tebar(); hiasi();
    z.benda = z.benda.filter((b) => {
      const s = b.d - z.jarak;
      if (b.j === 'orang') {
        if (Math.abs(s) < 46 && Math.abs(z.x - b.l) < .35 && z.isi.length < MUAT) { z.isi.push(b.n); o.bunyi('duduk', z.isi.length - 1); if (z.isi.length === MUAT) { o.bunyi('penuh'); kabari('Penuh, 6 orang!', '#FFC53D'); } lapor(); return false; }
      } else if (Math.abs(s) < 56 && Math.abs(z.x - b.l) < .56 && !z.kebal) {
        z.nyawa--; z.kebal = 1.4; z.guncang = .3; o.bunyi('gagal'); kabari(b.j === 'lubang' ? 'Aduh, lubang!' : 'Awas kerucut!', '#FFFFFF'); lapor();
        if (!z.nyawa) { z.main = false; o.selesai(z.skor); }
        return false;
      }
      return s > -400;
    });
    z.hiasan = z.hiasan.filter((b) => b.d - z.jarak > -400);
    if (z.jarak >= z.gerbang) {
      const n = z.isi.length, nama = KOTA[z.kota % 8]; z.skor += n; z.isi = []; z.kota++; z.gerbang += PANJANG;
      kabari(n ? n + ' orang sampai di ' + nama : nama, '#FFC53D'); o.bunyi(n ? 'sampai' : 'lewat', 3); lapor();
    }
    z.kabar.forEach((k) => { k.umur += dt; }); z.kabar = z.kabar.filter((k) => k.umur < 1.5).slice(-2);
  }
  const kotak = (a, b, l, t, r) => { x.beginPath(); if (x.roundRect) x.roundRect(a, b, l, t, r); else x.rect(a, b, l, t); x.fill(); };
  const taruh = (n, a, b, l) => { const g = I[n]; if (g.complete && g.naturalWidth) { const t = l * g.naturalHeight / g.naturalWidth; x.drawImage(g, a - l / 2, b - t / 2, l, t); } };
  const layar = (d) => yMobil() - (d - z.jarak) * u;
  function gambar() {
    if (!z) return;
    const J = jalan(), a = (W - J) / 2, L = lebar();
    x.save();
    x.fillStyle = '#CFE9B8'; x.fillRect(0, 0, W, H);
    if (z.guncang && !o.tenang) x.translate(Math.sin(z.guncang * 90) * 7 * z.guncang / .3, 0);
    /* laut di bawah jembatan */
    const n0 = Math.floor((z.jarak - 600) / PANJANG);
    for (let n = n0; n <= n0 + 2; n++) if (((n % 8) + 8) % 8 === 5) { const b = layar(n * PANJANG + 260), t = layar((n + 1) * PANJANG - 260); x.fillStyle = '#F3DFA6'; x.fillRect(-9, t - 16, W + 18, b - t + 32); x.fillStyle = '#4DB0F0'; x.fillRect(-9, t, W + 18, b - t); }
    x.fillStyle = '#F3E6C4'; x.fillRect(a - 40 * u, -9, J + 80 * u, H + 18);
    for (let n = n0; n <= n0 + 2; n++) if (((n % 8) + 8) % 8 === 5) {
      const b = layar(n * PANJANG + 260), t = layar((n + 1) * PANJANG - 260); x.fillStyle = '#4DB0F0'; x.fillRect(a - 41 * u, t, 31 * u, b - t); x.fillRect(a + J + 10 * u, t, 31 * u, b - t);
      for (let m = 0; m < 6; m++) { const y = t + (b - t) * (m + .5) / 6; if (y < -90 || y > H + 90) continue; x.strokeStyle = '#FFC53D'; x.lineWidth = 2.5 * u; x.beginPath(); [-1, 1].forEach((s) => { const p = W / 2 + s * (J / 2 + 14 * u); [30, 60, 90].forEach((q) => { x.moveTo(p, y); x.lineTo(p - s * 6 * u, y - q * u); x.moveTo(p, y); x.lineTo(p - s * 6 * u, y + q * u); }); }); x.stroke(); x.fillStyle = '#FFFFFF'; [-1, 1].forEach((s) => kotak(W / 2 + s * (J / 2 + 14 * u) - 9 * u, y - 13 * u, 18 * u, 26 * u, 6 * u)); }
    }
    x.fillStyle = '#FFFFFF'; x.fillRect(a - 6 * u, -9, J + 12 * u, H + 18); x.fillStyle = '#24437D'; x.fillRect(a, -9, J, H + 18);
    x.strokeStyle = '#FFC53D'; x.lineWidth = 4 * u; x.lineCap = 'round'; x.setLineDash([26 * u, 34 * u]); x.lineDashOffset = -(z.jarak * u) % (60 * u);
    [1, 2].forEach((q) => { x.beginPath(); x.moveTo(a + L * q, -60); x.lineTo(a + L * q, H + 60); x.stroke(); }); x.setLineDash([]);
    z.hiasan.forEach((b) => { const y = layar(b.d); if (y > -90 && y < H + 90) taruh(b.g, b.s ? W - 6 * u : 6 * u, y, 104 * u); });
    /* gerbang kota */
    const g = layar(z.gerbang);
    if (g > -80 && g < H + 80) { for (let q = 0; q < 12; q++) for (let r = 0; r < 2; r++) { x.fillStyle = (q + r) % 2 ? '#FFFFFF' : '#0B2A5B'; x.fillRect(a + J / 12 * q, g + r * 11 * u, J / 12 + .5, 11 * u); } }
    z.benda.forEach((b) => {
      const y = layar(b.d); if (y < -80 || y > H + 80) return;
      if (b.j === 'orang') {
        const p = b.l ? a + J + 24 * u : a - 24 * u, r = (27 + (o.tenang ? 0 : Math.sin(z.waktu * 6) * 2.5)) * u; x.fillStyle = z.isi.length < MUAT ? '#FFC53D' : '#D3DFF2'; x.beginPath(); x.arc(p, y, r, 0, 7); x.fill(); x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(p, y, 22 * u, 0, 7); x.fill(); taruh('orang' + b.n, p, y, 40 * u);
      } else if (b.j === 'lubang') {
        x.fillStyle = '#6F86B5'; x.beginPath(); x.ellipse(tengah(b.l), y, L * .37, 21 * u, .1, 0, 7); x.fill(); x.fillStyle = '#0B1B3D'; x.beginPath(); x.ellipse(tengah(b.l) + 1, y + 3 * u, L * .29, 14 * u, .1, 0, 7); x.fill();
      } else [-1, 0, 1].forEach((q) => {
        const p = tengah(b.l) + q * L * .28, k = 13 * u; x.fillStyle = '#E8551F'; kotak(p - k, y + 6 * u, k * 2, 7 * u, 3 * u); x.beginPath(); x.moveTo(p - k * .72, y + 8 * u); x.lineTo(p - 2.5 * u, y - 22 * u); x.lineTo(p + 2.5 * u, y - 22 * u); x.lineTo(p + k * .72, y + 8 * u); x.fill(); x.fillStyle = '#FFFFFF'; x.beginPath(); x.moveTo(p - k * .5, y); x.lineTo(p - k * .34, y - 8 * u); x.lineTo(p + k * .34, y - 8 * u); x.lineTo(p + k * .5, y); x.fill();
      });
    });
    if (!z.kebal || o.tenang || Math.floor(z.kebal * 9) % 2 === 0) { x.save(); x.translate(tengah(z.x), yMobil()); x.rotate((z.lajur - z.x) * .2); taruh('mobil', 0, 0, L * .92); x.restore(); }
    if (g > -80 && g < H + 80) { x.fillStyle = '#FFFFFF'; kotak(a - 14 * u, g - 62 * u, 8 * u, 74 * u, 3 * u); kotak(a + J + 6 * u, g - 62 * u, 8 * u, 74 * u, 3 * u); x.fillStyle = '#FFFFFF'; kotak(a - 20 * u, g - 66 * u, J + 40 * u, 46 * u, 12 * u); x.fillStyle = '#0B7D5C'; kotak(a - 17 * u, g - 63 * u, J + 34 * u, 40 * u, 10 * u); teks(KOTA[z.kota % 8], g - 42 * u, 21, '#FFFFFF'); }
    z.kabar.forEach((k, i) => { const y = H * .36 - i * 0 + (z.kabar.length - 1 - i) * -50 * u, naik = o.tenang ? 0 : k.umur * 16 * u; x.globalAlpha = Math.min(1, (1.5 - k.umur) * 4); x.font = '900 ' + 19 * u + 'px Montserrat, system-ui, sans-serif'; const l = Math.min(W - 24, x.measureText(k.t).width + 34 * u); x.fillStyle = k.warna; kotak((W - l) / 2, y - naik - 21 * u, l, 42 * u, 21 * u); teks(k.t, y - naik, 19, '#0B2A5B', W - 50 * u); x.globalAlpha = 1; });
    x.restore();
  }
  function teks(t, y, besar, warna, maks) { x.font = '900 ' + besar * u + 'px Montserrat, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = warna; x.fillText(t, W / 2, y + u, maks || jalan()); }
  const putar = (t) => { const dt = Math.min(.05, (t - lalu) / 1000); lalu = t; if (z.main) maju(dt); gambar(); raf = z.main ? requestAnimationFrame(putar) : 0; };
  const geser = (n) => { if (!z || !z.main) return; const l = Math.max(0, Math.min(2, z.lajur + n)); if (l !== z.lajur) { z.lajur = l; o.bunyi('geser', l * 3); } };
  /* ketuk kiri atau kanan mobil, atau geser jari ke samping */
  const turun = (e) => { tarik = { x: e.clientX, sudah: false }; const r = c.getBoundingClientRect(); geser(e.clientX - r.left < W / 2 ? -1 : 1); };
  const gerak = (e) => { if (tarik && Math.abs(e.clientX - tarik.x) > 46) { geser(e.clientX < tarik.x ? -1 : 1); tarik.x = e.clientX; } }, lepas = () => { tarik = null; };
  const tombol = (e) => { const n = { ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1 }[e.key]; if (n && z.main) { e.preventDefault(); geser(n); } };
  c.addEventListener('pointerdown', turun); c.addEventListener('pointermove', gerak); addEventListener('pointerup', lepas); addEventListener('pointercancel', lepas); addEventListener('keydown', tombol); addEventListener('resize', ukur);
  Object.keys(I).forEach((k) => { I[k].onload = () => { if (!raf) gambar(); }; });
  baru(); requestAnimationFrame(ukur);
  return {
    mulai() { cancelAnimationFrame(raf); baru(); z.main = true; lapor(); lalu = performance.now(); raf = requestAnimationFrame(putar); },
    hancur() { cancelAnimationFrame(raf); z.main = false; raf = 0; removeEventListener('pointerup', lepas); removeEventListener('pointercancel', lepas); removeEventListener('keydown', tombol); removeEventListener('resize', ukur); },
    geser, lihat: () => z
  };
};
