/* uji tampilan dan semua interaksi: node uji.js <folder gambar> */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const D = path.join(__dirname, 'situs'), O = process.argv[2] || '.', J = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(D, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': J[path.extname(f)] || 'text/plain' }); r.end(b); }); }).listen(8377);
  const b = await chromium.launch(), galat = []; let gagal = 0;
  const cek = (n, ok) => { if (!ok) gagal++; console.log(ok ? 'ok   ' : 'GAGAL', n); };
  await Promise.all([[390, 844], [320, 640], [720, 900], [1360, 850]].map(async ([w, h]) => {
    const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: w < 500 });
    p.on('pageerror', (e) => galat.push(e.message)); p.on('response', (r) => r.status() > 399 && galat.push(r.url())); 
    await p.goto('http://localhost:8377/'); await p.waitForTimeout(1300);
    cek(w + ' tidak melebar', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.body.scrollWidth <= innerWidth));
    cek(w + ' tombol minimal 44px', (await p.evaluate(() => [...document.querySelectorAll('button,a.tbl,nav a')].filter((e) => { const r = e.getBoundingClientRect(); return r.height < 44 || r.width < 34; }).length)) === 0);
    const L = await p.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 && !e.closest('.orang,.putar,.buka img') || (e.matches('button,a.tbl,nav a') && (r.height < 44 || r.width < 34)); }).map((e) => e.tagName + '.' + e.className + ' ' + e.textContent.slice(0, 20) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)).slice(0, 6));
    if (L.length) console.log(w, L);
    if (w === 390 || w === 1360) await p.screenshot({ path: `${O}/awal-${w}.png` });
    for (const e of await p.$$('img[loading=lazy]')) await e.evaluate((x) => { x.loading = 'eager'; });
    if (w) { await p.waitForTimeout(400); await p.addStyleTag({ content: 'header{position:relative!important}' }); await p.screenshot({ path: `${O}/penuh-${w}.png`, fullPage: true }); }
    if (w === 390) {
      for (let i = 0; i < 12; i++) await p.click(`#huruf button >> nth=${i}`);
      cek('huruf terakhir', (await p.textContent('#arti')).startsWith('Service'));
      for (let i = 0; i < 5; i++) { await p.click(`#orang button >> nth=${i}`); cek('pelanggan ' + i, (await p.$$('#papan div')).length === 4); }
      for (let i = 0; i < 5; i++) { await p.click(`#titik button >> nth=${i}`); await p.waitForTimeout(560); if (i === 3) for (let v = 0; v < 4; v++) { await p.click(`.pilih button >> nth=${v}`); } if (i === 3) await p.screenshot({ path: `${O}/jalur.png` }); }
      cek('sampai tujuan', (await p.textContent('#cerita')).includes('Sampai depan pintu'));
      const r = await (await p.$('#geser')).boundingBox(); await p.mouse.move(r.x + r.width - 20, r.y + 40); await p.mouse.down(); await p.mouse.move(r.x + r.width / 2, r.y + 40, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(560);
      cek('mobil digeser ke tengah', (await p.textContent('#cerita')).includes('Dijemput di rumah'));
      for (let i = 1; i < 7; i++) await p.click(`#kabin button >> nth=${i}`);
      cek('mobil penuh', (await p.textContent('#status')).startsWith('Penuh')); await p.locator('#kabin').scrollIntoViewIfNeeded(); await p.waitForTimeout(400); await p.locator('#kabin').screenshot({ path: `${O}/kabin.png` });
      for (let i = 0; i < 7; i++) await p.click(`#kabin button >> nth=${i}`); cek('mobil kosong', (await p.textContent('#status')).startsWith('Mobilnya'));
      let n = 0; for (let i = 0; i < 6; i++) { await p.click(`#kota button >> nth=${i}`); n += (await p.$$('#jadwal li')).length; } cek('14 jadwal', n === 14);
      for (let i = 0; i < 4; i++) { await p.click(`#perlu button >> nth=${i}`); const h = await p.getAttribute('#kirim', 'href'); cek('pesan ' + i, decodeURIComponent(h.split('text=')[1]) === await p.textContent('#pesan')); }
    }
    await p.close();
  }));
  cek('tanpa galat ' + galat.join(' '), !galat.length); await b.close(); srv.close(); process.exit(gagal ? 1 : 0);
})();
