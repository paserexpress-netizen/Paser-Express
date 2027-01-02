/* Bunyi interaktif, dibuat langsung oleh browser (Web Audio): tanpa berkas suara dan tanpa kuota.
   Dipakai bersama oleh website dan aplikasi pemesanan lewat window.PASER_SUARA. Tidak ada bunyi sebelum layar disentuh. */
const SUARA = typeof window === 'undefined' ? { main() {}, nyala: () => false, ubah() {}, dengar: () => () => {} } : (window.PASER_SUARA = window.PASER_SUARA || (() => {
  const KUNCI = 'paser-express-suara', pendengar = new Set(), akhir = {};
  let hidup = true, ac = null, keluar, ruang, derau, sentuh = false;
  try { hidup = localStorage.getItem(KUNCI) !== 'mati'; } catch (e) { /* mode privat */ }
  const siap = () => {
    if (ac) return ac;
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return null;
    /* di iPhone: tetap terdengar walau tombol senyapnya aktif */
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* belum didukung */ }
    ac = new A();
    const tekan = ac.createDynamicsCompressor(), utama = ac.createGain(), n = Math.floor(ac.sampleRate * .7), gema = ac.createBuffer(2, n, ac.sampleRate);
    tekan.threshold.value = -14; tekan.ratio.value = 5; tekan.attack.value = .003; tekan.release.value = .12;
    utama.gain.value = 1.4; tekan.connect(utama); utama.connect(ac.destination); keluar = tekan;
    for (let c = 0; c < 2; c++) { const d = gema.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
    const g = ac.createConvolver(), basah = ac.createGain(); g.buffer = gema; basah.gain.value = .16; g.connect(basah); basah.connect(tekan); ruang = g;
    derau = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = derau.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ac;
  };
  /* iPhone membisukan Web Audio saat mode senyap, kecuali ada pemutar media yang jalan: satu putaran hening, berhenti sendiri setelah 20 detik tanpa sentuhan */
  const iPhone = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let hening = null, jamHening = 0;
  const diamkan = () => { clearTimeout(jamHening); if (hening) hening.pause(); };
  const pancing = () => {
    if (!iPhone) return;
    if (!hening) {
      const n = 8000, w = new DataView(new ArrayBuffer(44 + n)), t = (p, q) => { for (let i = 0; i < q.length; i++) w.setUint8(p + i, q.charCodeAt(i)); };
      t(0, 'RIFF'); w.setUint32(4, 36 + n, true); t(8, 'WAVEfmt '); w.setUint32(16, 16, true); w.setUint16(20, 1, true); w.setUint16(22, 1, true); w.setUint32(24, 8000, true); w.setUint32(28, 8000, true); w.setUint16(32, 1, true); w.setUint16(34, 8, true); t(36, 'data'); w.setUint32(40, n, true);
      for (let i = 0; i < n; i++) w.setUint8(44 + i, 128);
      hening = new Audio(URL.createObjectURL(new Blob([w.buffer], { type: 'audio/wav' }))); hening.loop = true; hening.setAttribute('playsinline', ''); hening.setAttribute('x-webkit-airplay', 'deny');
    }
    if (hening.paused) { const j = hening.play(); if (j && j.catch) j.catch(() => {}); }
    clearTimeout(jamHening); jamHening = setTimeout(diamkan, 20000);
  };
  const buka = () => { sentuh = true; if (!hidup || !siap()) return; pancing(); if (ac.state !== 'running') ac.resume().catch(() => {}); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) diamkan(); });
  ['pointerup', 'touchend', 'keydown', 'click'].forEach((k) => addEventListener(k, buka, { capture: true, passive: true }));

  /* ---- alat musik kecil ---- */
  const selubung = (t, naik, lama, keras) => { const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(keras, t + naik); g.gain.exponentialRampToValueAtTime(.0001, t + naik + lama); g.connect(keluar); g.connect(ruang); return g; };
  const gelombang = (t, f, lama, keras, bentuk, f2, naik, saring) => {
    const o = ac.createOscillator(), g = selubung(t, naik || .004, lama, keras); o.type = bentuk || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + lama * .8);
    if (saring) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = saring; o.connect(l); l.connect(g); } else o.connect(g);
    o.start(t); o.stop(t + lama + .06);
  };
  const kayu = (t, f, k) => { gelombang(t, f, .34, .34 * k); gelombang(t, f * 3.93, .07, .1 * k); gelombang(t, f * 9.2, .025, .04 * k); };
  const lonceng = (t, f, k) => { gelombang(t, f, 1.1, .26 * k); gelombang(t, f * 2.01, .7, .09 * k); gelombang(t, f * 3.01, .35, .05 * k); };
  const ketuk = (t, f, k) => gelombang(t, f * 1.9, .09, .5 * k, 'sine', f);
  const desis = (t, f1, f2, lama, keras, naik) => {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = selubung(t, naik || lama * .35, lama, keras); s.buffer = derau; s.loop = true; b.type = 'bandpass'; b.Q.value = 1.1;
    b.frequency.setValueAtTime(f1, t); b.frequency.exponentialRampToValueAtTime(f2, t + lama); s.connect(b); b.connect(g); s.start(t, Math.random() * .4); s.stop(t + lama + (naik || lama * .35) + .06);
  };
  const klakson = (t, lama, k) => [415, 523].forEach((f) => gelombang(t, f, lama, .12 * k, 'square', 0, .012, 1500));
  const N = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093, 2349.32], nada = (i) => N[Math.max(0, Math.min(N.length - 1, i | 0))];
  /* tiap kota punya tiga nada sendiri */
  const KOTA = { grogot: [0, 2, 4], balikpapan: [2, 4, 7], samarinda: [4, 3, 5], penajam: [1, 3, 2], batukajang: [3, 1, 0], banjarmasin: [5, 4, 6] };

  const B = {
    ketuk: (t) => ketuk(t, 420, .5),
    pilih: (t, i) => kayu(t, nada(i), .7),
    huruf: (t, i) => kayu(t, nada(i), .95),
    hari: (t, i) => ketuk(t, 560 + (i % 7) * 45, .6),
    maju: (t, i) => { desis(t, 500, 2100, .16, .1); kayu(t + .05, nada(i), .6); kayu(t + .12, nada(i + 2), .7); },
    mundur: (t, i) => { desis(t, 1900, 500, .16, .08); kayu(t + .03, nada(i + 1), .5); kayu(t + .1, nada(i), .5); },
    buka: (t) => { desis(t, 450, 1700, .2, .12); ketuk(t + .08, 520, .3); },
    tutup: (t) => { desis(t, 1500, 420, .16, .1); ketuk(t + .07, 330, .3); },
    kota: (t, k) => (KOTA[k] || KOTA.grogot).forEach((i, q) => (q === 2 ? lonceng : kayu)(t + q * .085, nada(i), .75)),
    tukar: (t) => { desis(t, 600, 1800, .13, .12); desis(t + .13, 1800, 600, .13, .12); ketuk(t + .24, 480, .4); },
    tambah: (t, i) => gelombang(t, 380 + i * 45, .11, .4, 'sine', 620 + i * 70),
    kurang: (t, i) => gelombang(t, 560 + i * 60, .11, .34, 'sine', 330 + i * 40),
    duduk: (t, i) => { ketuk(t, 150, .9); desis(t, 900, 380, .1, .12, .01); kayu(t + .07, nada(i), .9); },
    bangun: (t, i) => { gelombang(t, 240, .1, .3, 'sine', 420); kayu(t + .04, nada(i), .35); },
    penuh: (t) => [0, 2, 3, 5].forEach((i, q) => kayu(t + .2 + q * .07, nada(i), .75)),
    barang: (t, i) => { ketuk(t, [215, 290, 170][i] || 215, 1); desis(t + .02, [1400, 2600, 800][i] || 1200, 500, .09, .14, .008); },
    angkat: (t, i) => { desis(t, 500, [1400, 2600, 900][i] || 1200, .1, .1, .02); ketuk(t + .05, 300, .25); },
    pintu: (t) => { ketuk(t, 210, .8); ketuk(t + .13, 235, .9); },
    bandara: (t) => { lonceng(t, 659.25, .55); lonceng(t + .2, 523.25, .55); },
    pelabuhan: (t) => [116.5, 146.8, 175].forEach((f) => gelombang(t, f, .6, .17, 'sawtooth', 0, .06, 620)),
    pin: (t) => { gelombang(t, 1200, .16, .22, 'sine', 420); ketuk(t + .15, 300, .7); },
    koin: (t) => { lonceng(t, 1318.5, .5); lonceng(t + .075, 1760, .65); },
    laju: (t) => { gelombang(t, 85, .42, .3, 'sawtooth', 190, .08, 420); desis(t + .05, 320, 1500, .36, .2, .16); },
    klakson: (t) => { klakson(t, .09, 1); klakson(t + .15, .15, 1); },
    lewat: (t, i) => kayu(t, nada(i), .75),
    speed: (t) => { gelombang(t, 95, .5, .2, 'sawtooth', 165, .1, 480); desis(t, 700, 2600, .42, .24, .1); desis(t + .32, 2200, 600, .34, .15, .06); },
    ferry: (t) => [98, 123.5, 147].forEach((f) => gelombang(t, f, .9, .18, 'sawtooth', 0, .09, 560)),
    jembatan: (t) => [0, 1, 2, 3, 5].forEach((i, q) => gelombang(t + q * .055, nada(i) / 2, .4, .2, 'triangle')),
    darat: (t) => B.klakson(t),
    geser: (t, i) => ketuk(t, 700 + i * 22, .4),
    gagal: (t) => { gelombang(t, 262, .12, .32, 'triangle'); gelombang(t + .11, 208, .18, .32, 'triangle'); },
    hapus: (t) => { desis(t, 1600, 260, .22, .18, .02); ketuk(t + .16, 140, .6); },
    kirim: (t) => { desis(t, 500, 3200, .24, .16); gelombang(t + .06, 660, .16, .22, 'sine', 1320); },
    sampai: (t) => { [2, 3, 5].forEach((i, q) => lonceng(t + q * .12, nada(i), .6)); },
    /* Finance: uang masuk naik, uang keluar turun, lunas seperti laci kasir */
    masuk: (t) => { [2, 4, 7].forEach((i, q) => kayu(t + q * .07, nada(i), .75)); lonceng(t + .21, nada(9), .5); },
    keluar: (t) => { [5, 3, 1].forEach((i, q) => kayu(t + q * .075, nada(i), .7)); desis(t + .16, 1300, 420, .14, .09); },
    lunas: (t) => { ketuk(t, 190, .8); desis(t + .03, 900, 2800, .1, .14, .01); lonceng(t + .12, 1318.5, .6); lonceng(t + .2, 1760, .6); lonceng(t + .28, 2093, .5); },
    /* pesanan masuk: dentang seperti panggilan di lounge, lalu klakson siap berangkat */
    berhasil: (t) => { [659.25, 523.25, 587.33, 783.99].forEach((f, q) => lonceng(t + q * .24, f, .85)); klakson(t + 1.35, .09, .8); klakson(t + 1.5, .15, .8); }
  };
  const main = (n, i) => {
    if (!hidup || !sentuh || !B[n] || !siap()) return;
    const kini = performance.now(); if (kini - (akhir[n] || -99) < 35) return; akhir[n] = kini;
    const bunyi = () => B[n](ac.currentTime + .005, i || 0);
    if (ac.state === 'running') bunyi(); else ac.resume().then(() => { if (performance.now() - kini < 1500) bunyi(); }).catch(() => {});
  };
  return {
    main, nyala: () => hidup, nama: Object.keys(B),
    ubah() { hidup = !hidup; try { localStorage.setItem(KUNCI, hidup ? 'nyala' : 'mati'); } catch (e) { /* mode privat */ } if (hidup) { buka(); main('koin'); } else { diamkan(); if (ac) ac.suspend(); } pendengar.forEach((f) => f()); },
    dengar(f) { pendengar.add(f); return () => pendengar.delete(f); },
    /* untuk uji: rekam satu bunyi tanpa pengeras suara */
    rekam(n, i, detik) { const lama = [ac, keluar, ruang, derau]; const o = new OfflineAudioContext(2, 48000 * detik, 48000), A = window.AudioContext; ac = null; window.AudioContext = function () { return o; }; siap(); window.AudioContext = A; B[n](.5, i || 0); [ac, keluar, ruang, derau] = lama; return o.startRendering(); }
  };
})());
