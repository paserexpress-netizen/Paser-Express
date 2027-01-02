/* Pembaca foto Finance: tulisan (Tesseract) dan barcode (ZXing). Pembacaan berjalan di HP. Foto paket yang dilampirkan
   dikecilkan di sini dulu, lalu dikirim Finance ke server sendiri; foto lain tidak dikirim ke mana pun.
   Dimuat hanya saat pertama dipakai. */
import { createWorker } from 'tesseract.js';
import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader';
const D = new URL('baca/', document.baseURI).href; let mesin, lapor = () => {}, siap;
const barcode = () => siap || (siap = fetch(D + 'barcode.wasm').then((r) => { if (!r.ok) throw Error('barcode ' + r.status); return r.arrayBuffer(); }).then((wasmBinary) => prepareZXingModule({ overrides: { wasmBinary }, fireImmediately: true })).catch((e) => { siap = null; throw e; }));
/* Tesseract diam selamanya kalau berkasnya gagal dimuat, jadi berkasnya dipastikan ada dulu dan tiap tahap diberi batas waktu */
const batas = (p, ms) => { let j; return Promise.race([p, new Promise((_, tidak) => { j = setTimeout(() => tidak(Error('terlalu lama')), ms); })]).finally(() => clearTimeout(j)); };
const adaBerkas = () => Promise.all(['pekerja.js', 'inti.js', 'ind.traineddata.gz'].map(async (n) => { const r = await fetch(D + n); if (!r.ok) throw Error(n + ' ' + r.status); await r.arrayBuffer(); }));
const tulisan = () => mesin || (mesin = batas(adaBerkas().then(() => mulaiTulisan()), 9e4).catch((e) => { mesin = null; throw e; }));
const mulaiTulisan = () => (createWorker('ind', 1, { workerPath: D + 'pekerja.js', corePath: D + 'inti.js', langPath: D.replace(/\/$/, ''), workerBlobURL: false, logger: (m) => { if (m.status === 'recognizing text') lapor(m.progress); } }).then(async (w) => { await w.setParameters({ tessedit_pageseg_mode: '4', preserve_interword_spaces: '1' }); return w; }));
const buka = (f) => new Promise((ya, tidak) => { const u = URL.createObjectURL(f), g = new Image(); g.onload = () => { URL.revokeObjectURL(u); ya(g); }; g.onerror = () => { URL.revokeObjectURL(u); tidak(Error('bukan gambar')); }; g.src = u; });
/* kanvas dilepas sesudah tiap foto; HP cepat kehabisan memori kalau fotonya puluhan */
const PAKAI = [], lepas = () => { PAKAI.splice(0).forEach((c) => { c.width = c.height = 0; }); };
const kanvas = (g, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; PAKAI.push(c); const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(g, 0, 0, w, h); return [c, x]; };
const kodeUtuh = async (data) => (await readBarcodes(data, { tryHarder: true, maxNumberOfSymbols: 6 })).filter((r) => r.isValid && r.text), kode = async (data) => (await kodeUtuh(data)).map((r) => r.text.trim());
const putar = (c, s) => { const a = Math.abs(Math.cos(s)), b = Math.abs(Math.sin(s)), n = document.createElement('canvas'), y = n.getContext('2d', { willReadFrequently: true }); PAKAI.push(n); n.width = Math.round(c.width * a + c.height * b); n.height = Math.round(c.width * b + c.height * a); y.fillStyle = '#fff'; y.fillRect(0, 0, n.width, n.height); y.translate(n.width / 2, n.height / 2); y.rotate(-s); y.drawImage(c, -c.width / 2, -c.height / 2); y.setTransform(1, 0, 0, 1, 0, 0); return [n, y]; };
/* kemiringan kecil: dicoba -12 sampai 12 derajat, dipilih yang baris tulisannya paling tegas terpisah */
const miring = (c) => {
  const w = 480, h = Math.round(c.height * w / c.width), p = kanvas(c, w, h)[1].getImageData(0, 0, w, h).data, T = []; for (let y = 1; y < h - 1; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, g = p[i + w * 4] - p[i - w * 4]; if (g > 40 || g < -40) T.push(x - w / 2, y - h / 2); }
  let baik = 0, nilai = -1; const coba = (q) => { const s = Math.sin(q * Math.PI / 180), k = Math.cos(q * Math.PI / 180), R = new Float64Array(h * 2 + w); for (let i = 0; i < T.length; i += 2) R[Math.round(T[i + 1] * k - T[i] * s + h + w / 2)]++; let v = 0; for (const z of R) v += z * z; if (v > nilai * (q ? 1 : .97)) { nilai = v; baik = q; } };
  if (T.length < 400) return 0; for (let q = -12; q <= 12; q++) coba(q); const b = baik; for (let q = b - .75; q <= b + .75; q += .25) coba(q); return baik * Math.PI / 180;
};
const jpeg = (c, m) => new Promise((ya, tidak) => c.toBlob((b) => (b ? ya(b) : tidak(Error('gambar'))), 'image/jpeg', m));
/* digambar ulang, jadi lokasi dan keterangan lain di foto aslinya tidak ikut */
const kecilkan = async (g) => {
  const W = g.naturalWidth, H = g.naturalHeight, u = (n) => { const k = Math.min(1, n / Math.max(W, H)); return kanvas(g, Math.round(W * k), Math.round(H * k))[0]; }, c = u(1400);
  let foto; for (const m of [.78, .6, .42]) { foto = await jpeg(c, m); if (foto.size < 9e5) break; }
  return { foto, gambar: u(640).toDataURL('image/jpeg', .7) };
};
export async function kecil(berkas) { try { return await kecilkan(await buka(berkas)); } finally { lepas(); } }
/* cukup(kode) benar: barcode-nya sudah dikenal, tulisannya tidak perlu dibaca */
export async function foto(berkas, kabar, cukup) { try { return await bacaSatu(berkas, kabar, cukup); } finally { lepas(); } }
async function bacaSatu(berkas, kabar, cukup) {
  const g = await buka(berkas), W = g.naturalWidth, H = g.naturalHeight, k = Math.min(2000 / Math.max(W, 700), 3200 / H, W < 900 ? 2 : 1); let [c, x] = kanvas(g, Math.round(W * k), Math.round(H * k)), d = x.getImageData(0, 0, c.width, c.height);
  let kd = []; try {
    await barcode(); const L = await kodeUtuh(d); kd = L.map((r) => r.text.trim());
    /* label rebah: ditegakkan mengikuti arah barcode */
    const P = L.filter((r) => /128|39|93|ITF|Codabar/i.test(r.format)).map((r) => r.position)[0], s = P ? Math.atan2(P.topRight.y - P.topLeft.y, P.topRight.x - P.topLeft.x) : 0;
    if (Math.abs(s) > .5) { [c, x] = putar(c, s); d = x.getImageData(0, 0, c.width, c.height); }
  } catch (e) { console.warn(e); }
  if (cukup && cukup(kd)) return Object.assign({ teks: '', kode: kd }, await kecilkan(g));
  const m = miring(c); if (Math.abs(m) > .01) { [c, x] = putar(c, m); d = x.getImageData(0, 0, c.width, c.height); }
  /* hitam putih lembut; layar gelap dibalik supaya tulisannya terbaca */
  const p = d.data; let jml = 0; for (let i = 0; i < p.length; i += 4) { const v = p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11; p[i] = p[i + 1] = p[i + 2] = v; jml += v; }
  if (jml / (p.length / 4) < 105) for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = 255 - p[i];
  x.putImageData(d, 0, 0); lapor = kabar || lapor; const w = await tulisan(), r = await batas(w.recognize(c), 6e4).catch((e) => { mesin = null; w.terminate(); throw e; });
  return Object.assign({ teks: r.data.text, kode: kd }, await kecilkan(g));
}
/* gambar QRIS: isi kodenya dan pola kotaknya, supaya bisa digambar ulang dengan tajam. Pola: satu digit hex untuk empat kotak */
export async function qr(berkas) {
  const g = await buka(berkas), B = Math.max(g.naturalWidth, g.naturalHeight); await barcode();
  for (const u of [1400, 800, 2400]) {
    const k = Math.min(u / B, 3), [, x] = kanvas(g, Math.round(g.naturalWidth * k), Math.round(g.naturalHeight * k)), R = (await readBarcodes(x.getImageData(0, 0, x.canvas.width, x.canvas.height), { tryHarder: true, formats: ['QRCode'], maxNumberOfSymbols: 4 })).filter((r) => r.isValid && r.text), r = R.filter((q) => /^000201/.test(q.text))[0] || R[0];
    if (!r) continue; const { data, width: w, height: h } = r.symbol, gelap = (i, j) => data[j * w + i] < 128; let a = w, b = h, c = -1; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (gelap(i, j)) { a = Math.min(a, i); b = Math.min(b, j); c = Math.max(c, i); }
    const sisi = c - a + 1; let bit = ''; for (let n = 0; n < sisi * sisi; n += 4) { let v = 0; for (let m = 0; m < 4; m++) { const q = n + m; v = v * 2 + (q < sisi * sisi && gelap(a + q % sisi, b + Math.floor(q / sisi)) ? 1 : 0); } bit += v.toString(16); }
    return { teks: r.text.trim(), sisi, bit };
  }
  return null;
}
export async function video(v) {
  if (!v.videoWidth) return []; await barcode(); const k = Math.min(1, 1280 / v.videoWidth), [, x] = kanvas(v, Math.round(v.videoWidth * k), Math.round(v.videoHeight * k));
  return kode(x.getImageData(0, 0, x.canvas.width, x.canvas.height));
}
