#!/usr/bin/env python3
"""Penyimpan catatan Finance Paser Express. Hanya bisa dihubungi Nginx lewat soket di server ini; login diperiksa Nginx.
Pakai: layanan.py <folder data> <soket>"""
import base64, csv, hashlib, hmac, http.client, io, json, math, os, re, secrets, shutil, socketserver, sqlite3, subprocess, sys, tarfile, tempfile, threading, time
from datetime import date, datetime, timedelta, timezone
from http.cookies import CookieError, SimpleCookie
from http.server import BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlsplit

DATA, SOKET = sys.argv[1], sys.argv[2]
HALAMAN = sys.argv[3] if len(sys.argv) > 3 else '/var/lib/paser-finance/halaman'
WITA, KUNCI = timezone(timedelta(hours=8)), threading.RLock()
JALUR = re.compile(r'^(catatan/[a-z0-9-]{1,60}|atur/utama)$')
MAKS_KIRIM, MAKS_BERKAS, MAKS_SEMUA = 1_500_000, 3_000_000, 300_000_000



def versi_halaman():
    """tanda versi halaman yang terpasang; HP yang masih membuka versi lama memuat ulang sendiri saat tanda ini berubah"""
    h = hashlib.sha256()
    for j, _, N in sorted(os.walk(HALAMAN)):
        for n in sorted(N):
            if n in ('app.js', 'index.html', 'baca.js'):
                with open(os.path.join(j, n), 'rb') as f:
                    h.update(f.read())
    return h.hexdigest()[:12]


VERSI = versi_halaman()
os.umask(0o077)
db = sqlite3.connect(os.path.join(DATA, 'buku.db'), check_same_thread=False, isolation_level=None)
db.executescript('''PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;
CREATE TABLE IF NOT EXISTS dok(jalur TEXT PRIMARY KEY, isi TEXT NOT NULL, v INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS riwayat(v INTEGER PRIMARY KEY, waktu TEXT NOT NULL, siapa TEXT NOT NULL, jalur TEXT NOT NULL, isi TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS tanda(k TEXT PRIMARY KEY, n TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS notif(alamat TEXT PRIMARY KEY, siapa TEXT NOT NULL, waktu TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS tamu(nama TEXT PRIMARY KEY, peran TEXT NOT NULL, garam BLOB NOT NULL, kunci BLOB NOT NULL, dibuat TEXT NOT NULL, masuk TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS sesi(k TEXT PRIMARY KEY, nama TEXT NOT NULL, sampai INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS kerja(n INTEGER PRIMARY KEY AUTOINCREMENT, waktu TEXT NOT NULL, siapa TEXT NOT NULL, jenis TEXT NOT NULL, id TEXT NOT NULL, nilai REAL NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS kerja_hari ON kerja(waktu);
CREATE TABLE IF NOT EXISTS lepas(nama TEXT PRIMARY KEY, isi TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS pelanggan(hp TEXT PRIMARY KEY, nama TEXT NOT NULL, garam BLOB NOT NULL, kunci BLOB NOT NULL, dibuat TEXT NOT NULL, masuk TEXT NOT NULL DEFAULT '', siapa TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS pendaftar(id TEXT PRIMARY KEY, hp TEXT NOT NULL, nama TEXT NOT NULL, garam BLOB NOT NULL, kunci BLOB NOT NULL, kode TEXT NOT NULL, waktu INTEGER NOT NULL, status TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS sesip(k TEXT PRIMARY KEY, hp TEXT NOT NULL, sampai INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS koin(n INTEGER PRIMARY KEY AUTOINCREMENT, waktu TEXT NOT NULL, hp TEXT NOT NULL, jumlah INTEGER NOT NULL, jenis TEXT NOT NULL, ref TEXT NOT NULL, ket TEXT NOT NULL DEFAULT '', siapa TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS koin_hp ON koin(hp);
CREATE INDEX IF NOT EXISTS koin_ref ON koin(ref);
CREATE UNIQUE INDEX IF NOT EXISTS koin_sekali ON koin(jenis, ref) WHERE jenis IN ('topup', 'bonus');
CREATE TABLE IF NOT EXISTS topup(id TEXT PRIMARY KEY, hp TEXT NOT NULL, jumlah INTEGER NOT NULL, waktu INTEGER NOT NULL, status TEXT NOT NULL DEFAULT '', foto TEXT NOT NULL, siapa TEXT NOT NULL DEFAULT '', ket TEXT NOT NULL DEFAULT '');''')
db.execute('INSERT OR IGNORE INTO tanda VALUES("lahir", ?)', (os.urandom(6).hex(),))
db.execute('INSERT OR IGNORE INTO tanda VALUES("samar", ?)', (os.urandom(24).hex(),))
SAMAR = bytes.fromhex(db.execute('SELECT n FROM tanda WHERE k="samar"').fetchone()[0])
LAHIR = db.execute('SELECT n FROM tanda WHERE k="lahir"').fetchone()[0]


def gabung(a, b):
    o = dict(a)
    for k, x in b.items():
        o[k] = gabung(o[k], x) if isinstance(x, dict) and isinstance(o.get(k), dict) else x
    return o


def versi():
    return db.execute('SELECT COALESCE(MAX(v), 0) FROM riwayat').fetchone()[0]


def cadangkan():
    """sekali sehari, sebelum perubahan pertama; 30 hari terakhir disimpan"""
    folder = os.path.join(DATA, 'cadangan'); os.makedirs(folder, mode=0o700, exist_ok=True)
    # riwayat perubahan disimpan setahun; baris terakhir selalu ada karena nomor versinya dipakai
    ke = os.path.join(folder, datetime.now(WITA).strftime('buku-%Y-%m-%d.db'))
    if os.path.exists(ke):
        return
    salinan = sqlite3.connect(ke + '.baru')
    with salinan:
        db.backup(salinan)
    db.execute('DELETE FROM riwayat WHERE waktu < ? AND v < (SELECT MAX(v) FROM riwayat)', ((datetime.now(WITA) - timedelta(days=366)).isoformat(timespec='seconds'),))
    salinan.close(); os.replace(ke + '.baru', ke)
    for lama in sorted(f for f in os.listdir(folder) if re.fullmatch(r'buku-[\d-]{10}\.db', f))[:-30]:
        os.remove(os.path.join(folder, lama))


class Salah(Exception):
    pass


def tulis(siapa, m, hp=None):
    jalur, jenis, isi = m.get('jalur'), m.get('jenis'), m.get('isi')
    if not isinstance(jalur, str) or not JALUR.match(jalur) or jenis not in ('set', 'update') or not isinstance(isi, dict) or (jalur == 'catatan/koin') != (siapa == 'koin'):
        raise Salah('invalid_argument')
    with KUNCI:
        if os.path.getsize(os.path.join(DATA, 'buku.db')) > MAKS_SEMUA:
            raise Salah('quota_exceeded')
        cadangkan()
        db.execute('BEGIN IMMEDIATE')
        try:
            ada = db.execute('SELECT isi FROM dok WHERE jalur=?', (jalur,)).fetchone()
            if jenis == 'update' and not ada:
                raise Salah('invalid_argument')
            # "set" pada berkas yang sudah ada tetap digabung, supaya kiriman ulang tidak menghapus apa pun
            lama = json.loads(ada[0]) if ada else {}
            isi = jaga_koin(lama, isi); baru = gabung(lama, isi) if ada else json.loads(json.dumps(isi))
            koin = selaras_koin(siapa, lama, baru, isi['rows'], hp) if isinstance(isi.get('rows'), dict) else False
            baru = json.dumps(baru, ensure_ascii=False, separators=(',', ':'))
            if len(baru) > MAKS_BERKAS:
                raise Salah('quota_exceeded')
            v = versi() + 1
            db.execute('INSERT INTO dok VALUES(?,?,?) ON CONFLICT(jalur) DO UPDATE SET isi=excluded.isi, v=excluded.v', (jalur, baru, v))
            db.execute('INSERT INTO riwayat VALUES(?,?,?,?,?)', (v, datetime.now(WITA).isoformat(timespec='seconds'), siapa, jalur, json.dumps(isi, ensure_ascii=False, separators=(',', ':'))))
            db.execute('COMMIT')
        except BaseException:
            db.execute('ROLLBACK'); raise
    baru = json.loads(baru); L = lama.get('rows') or {}
    awasi_hapus([id for id, a in L.items() if a and a.get('kas') != 'web' and not (baru.get('rows') or {}).get(id)])
    if koin:
        catat_koin()
    for k in {r['kra'] for id, r in (baru.get('rows') or {}).items() if r and r.get('srh') and isinstance(r.get('kra'), str) and r['kra'] and r['srh'] != (L.get(id) or {}).get('srh') and siapa != 'kurir-' + r['kra']}:
        kabarkan('antar', k)
    # baru minta diantar, atau yang ditunggu baru tiba: semua kurir dikabari
    if not siapa.startswith('kurir-') and any(minta_antar(r) > minta_antar(L.get(id)) and not (L.get(id) or {}).get('srh') for id, r in (baru.get('rows') or {}).items()):
        for k in daftar_kurir()['kurir']:
            kabarkan('antar', k)
    # order baru dialihkan ke mitra lepas, atau yang sudah disanggupi ditarik kembali
    for id, a in L.items():
        if a and a.get('lps') and jawaban(a) == 'siap' and ((baru['rows'].get(id) or {}).get('lps'), (baru['rows'].get(id) or {}).get('lpa')) != (a['lps'], a.get('lpa')):
            kabarkan('tarik', a['lps'])
    for id, r in (baru.get('rows') or {}).items():
        if r and isinstance(r.get('lps'), str) and r['lps'] and r.get('lpa') and r['lpa'] != (L.get(id) or {}).get('lpa'):
            kabarkan('lepas', r['lps'])
    return {'v': v, 'isi': baru}


HAPUS, diingatkan = [], [-9e9]


def awasi_hapus(I):
    """5 catatan atau lebih terhapus dalam 10 menit: HP owner berbunyi, paling sering sekali per 10 menit"""
    if not I:
        return
    with KUNCI:
        kini = time.monotonic(); HAPUS[:] = [x for x in HAPUS if kini - x < 600] + [kini] * len(I)
        if len(HAPUS) < 5 or kini - diingatkan[0] < 600:
            return
        diingatkan[0] = kini
    kabarkan('terhapus')


# ---- cadangan lengkap: semua data dan foto dalam satu berkas bersandi. Sandinya hanya dipegang di memori sampai berkasnya selesai diunduh.
UNDUH, unduh_jalan = {}, threading.Lock()


def siapkan_unduh(siapa, m):
    s = m.get('sandi')
    if not isinstance(s, str) or not 10 <= len(s) <= 100 or not s.isprintable():
        raise Salah('invalid_argument')
    k = secrets.token_urlsafe(24)
    with KUNCI:
        for x in [x for x, q in UNDUH.items() if q[2] < time.time() or q[0] == siapa]:
            del UNDUH[x]
        UNDUH[k] = (siapa, s, time.time() + 900)
    return dict(kabar_unduh(), kode=k)


def kabar_unduh():
    with KUNCI:
        a = db.execute("SELECT n FROM tanda WHERE k='unduh'").fetchone(); w = db.execute("SELECT MIN(waktu) FROM riwayat").fetchone()[0]
    return {'akhir': a[0] if a else '', 'mulai': w or ''}


def isi_cadangan(tmp):
    """[(nama, alamat berkas, ukuran)]; buku disalin utuh lewat SQLite, jadi tetap benar walau sedang ada yang mengisi"""
    buku = os.path.join(tmp, 'buku.db'); b = sqlite3.connect(buku)
    try:
        with KUNCI:
            db.backup(b)
        b.execute('PRAGMA journal_mode=DELETE')
        n = sum(1 for (i,) in b.execute("SELECT isi FROM dok WHERE jalur LIKE 'catatan/%'") for r in (json.loads(i).get('rows') or {}).values() if r)
    finally:
        b.close()
    F = [('foto/' + q.name, q.path, q.stat().st_size) for q in os.scandir(FOTO) if q.is_file() and KODE_FOTO.fullmatch(q.name.split('.')[0])] if os.path.isdir(FOTO) else []
    t = os.path.join(tmp, 'cadangan.json')
    with open(t, 'w') as f:
        json.dump({'waktu': datetime.now(WITA).isoformat(timespec='seconds'), 'catatan': n, 'foto': len(F)}, f)
    return [('buku.db', buku, os.path.getsize(buku))] + F + ([('notif.pem', PEM, os.path.getsize(PEM))] if os.path.isfile(PEM) else []) + [('cadangan.json', t, os.path.getsize(t))]


def tulis_owner(siapa, m):
    """Menghapus harus disebut sengaja di m['hapus']. Halaman versi lama yang masih terbuka di HP mengirim baris yang tidak tampil sebagai hapus;
    yang begitu diabaikan, lalu isi yang benar dikirim balik supaya tampil lagi."""
    jalur, isi, H = m.get('jalur'), m.get('isi'), m.get('hapus')
    R = isi.get('rows') if isinstance(isi, dict) else None
    if isinstance(R, dict) and isinstance(jalur, str) and JALUR.match(jalur):
        H = set(x for x in H if isinstance(x, str)) if isinstance(H, list) else set()
        sisa = {id: r for id, r in R.items() if r is not None or id in H}
        if len(sisa) < len(R):
            print('hapus tanpa tanda diabaikan:', siapa, len(R) - len(sisa), file=sys.stderr, flush=True)
            if not sisa:
                with KUNCI:
                    a = db.execute('SELECT isi, v FROM dok WHERE jalur=?', (jalur,)).fetchone()
                return {'v': a[1] if a else 0, 'isi': json.loads(a[0]) if a else {'rows': {}}}
            m = dict(m, isi=dict(isi, rows=sisa))
    return tulis(siapa, m)


def jejak_hapus():
    """{id: (jalur, waktu, siapa, baris terakhir)} untuk catatan yang sekarang tidak ada lagi, disusun ulang dari riwayat"""
    with KUNCI:
        ada = {id for (i,) in db.execute("SELECT isi FROM dok WHERE jalur LIKE 'catatan/%'") for id, r in (json.loads(i).get('rows') or {}).items() if r}
        L = db.execute("SELECT waktu, siapa, jalur, isi FROM riwayat WHERE jalur LIKE 'catatan/%' AND jalur != 'catatan/koin' ORDER BY v").fetchall()
    B, H = {}, {}
    for w, s, j, i in L:
        for id, r in (json.loads(i).get('rows') or {}).items():
            if isinstance(r, dict):
                B[j, id] = gabung(B.get((j, id)) or {}, r)
            elif B.get((j, id)):
                H[id] = (j, w, s, B.pop((j, id)))
    return {id: h for id, h in H.items() if id not in ada and h[3].get('d') and h[3].get('t')}


def terhapus():
    sejak = (datetime.now(WITA) - timedelta(days=60)).isoformat(timespec='seconds')
    L = sorted(((w, s, id, r) for id, (j, w, s, r) in jejak_hapus().items() if w >= sejak), key=lambda x: x[0])
    O, g, lalu = [], 0, None
    for w, s, id, r in L:
        kini = datetime.fromisoformat(w)
        if not lalu or lalu[0] != s or (kini - lalu[1]).total_seconds() > 3:
            g += 1
        lalu = (s, kini)
        O.append(dict({k: r.get(k) or '' for k in ('name', 'ref', 'cat', 'note', 'd')}, id=id, w=w, siapa=s, g='g%d' % g, amt=r.get('amt') or 0, total=r.get('total') or 0))
    return O[::-1][:300]


def pulihkan(siapa, m):
    I = m.get('ids')
    if not isinstance(I, list) or not 0 < len(I) <= 300 or not all(isinstance(x, str) for x in I):
        raise Salah('invalid_argument')
    with KUNCI:
        H, K = jejak_hapus(), {}
        for id in I:
            if id in H:
                j, _, _, r = H[id]
                K.setdefault(j, {})[id] = {k: x for k, x in r.items() if k not in ('mh', 'mha')}
        for j, R in K.items():
            tulis(siapa, {'jalur': j, 'jenis': 'set', 'isi': {'rows': R}})
    return {'daftar': terhapus()}


# ---- foto paket. Dikirim owner atau admin, dibuka customer lewat /foto/<kode>. Kodenya acak 128 bit, jadi tidak bisa ditebak,
# dan hanya terbuka selama masih dipasang di sebuah paket (kolom fb = foto berangkat, fbx = foto berangkat kedua dan seterusnya dipisah spasi, ft = foto tiba).
# fa = foto bukti antar dari kurir, fk = foto saat diambil customer di kantor; linknya diteruskan admin ke customer.
FOTO, KODE_FOTO = os.path.join(DATA, 'foto'), re.compile(r'[\w-]{22}', re.A)
BANYAK_FOTO = re.compile(r'[\w-]{22}( [\w-]{22}){0,18}', re.A)
MAKS_FOTO, MAKS_FOTO_SEMUA, SISA_DISK, HARI_FOTO = 1_200_000, 3_000_000_000, 1_500_000_000, 100
bersih_terakhir = 0


def bersihkan_jpeg(b):
    """memastikan isinya JPEG dan membuang keterangan tersembunyi seperti lokasi GPS"""
    if b[:3] != b'\xff\xd8\xff':
        raise Salah('invalid_argument')
    o, i, ukuran = bytearray(b[:2]), 2, False
    while True:
        if i + 4 > len(b) or b[i] != 0xFF:
            raise Salah('invalid_argument')
        m = b[i + 1]
        if m == 0xFF:
            i += 1; continue
        n = int.from_bytes(b[i + 2:i + 4], 'big')
        if n < 2 or i + 2 + n > len(b):
            raise Salah('invalid_argument')
        if m in (0xC0, 0xC1, 0xC2):
            ukuran = n >= 8 and all(0 < int.from_bytes(b[i + k:i + k + 2], 'big') <= 4096 for k in (5, 7))
        if m == 0xDA:
            z = b.rfind(b'\xff\xd9')
            if not ukuran or z < i:
                raise Salah('invalid_argument')
            return bytes(o + b[i:z + 2])
        if m == 0xEE or not (0xE1 <= m <= 0xEF or m == 0xFE):
            o += b[i:i + 2 + n]
        i += 2 + n


def rapikan_foto():
    """tiap enam jam: buang foto yang lewat 100 hari, dan yang dua hari tidak dipasang di paket mana pun"""
    global bersih_terakhir
    if bersih_terakhir and time.monotonic() - bersih_terakhir < 21600:
        return
    bersih_terakhir = time.monotonic(); dipakai = set()
    for (i,) in db.execute("SELECT isi FROM dok WHERE jalur LIKE 'catatan/%'"):
        dipakai.update(re.findall(r'"(?:f[abkt]|lpf)":"([\w-]{22})"', i, re.A))
        for L in re.findall(r'"fbx":"([\w -]+)"', i, re.A):
            dipakai.update(L.split())
    dipakai.update(json.loads(i).get('foto') for (i,) in db.execute('SELECT isi FROM lepas')); dipakai.update(f for (f,) in db.execute('SELECT foto FROM topup'))
    for f in list(os.scandir(FOTO)):
        umur = time.time() - f.stat().st_mtime
        if umur > HARI_FOTO * 86400 or umur > 2 * 86400 and f.name not in dipakai:
            os.remove(f.path)


def simpan_foto(b):
    b = bersihkan_jpeg(b)
    with KUNCI:
        os.makedirs(FOTO, mode=0o700, exist_ok=True); rapikan_foto()
        if shutil.disk_usage(FOTO).free < SISA_DISK or sum(f.stat().st_size for f in os.scandir(FOTO)) > MAKS_FOTO_SEMUA:
            raise Salah('quota_exceeded')
        kode = secrets.token_urlsafe(16); ke = os.path.join(FOTO, kode)
        with open(ke + '.baru', 'wb') as f:
            f.write(b)
        os.replace(ke + '.baru', ke)
    return {'kode': kode}


def buka_foto(kode, umum):
    if not KODE_FOTO.fullmatch(kode):
        return None
    try:
        with open(os.path.join(FOTO, kode), 'rb') as f:
            b = f.read()
    except OSError:
        return None
    if umum:
        with KUNCI:
            pola = re.compile(r'"(?:f[abkt]":"|fbx":"(?:[\w-]{22} )*)%s[" ]' % re.escape(kode), re.A)
            if not any(pola.search(i) for (i,) in db.execute("SELECT isi FROM dok WHERE jalur LIKE 'catatan/%' AND instr(isi, ?)", (kode,))):
                return None
    return b


HABIS = """<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Foto paket</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#F2F6FD;color:#0B2A5B;font:700 18px/1.5 system-ui,sans-serif;text-align:center"><p style="padding:24px">Foto ini sudah tidak tersedia.<br>Tanyakan ke admin Paser Express lewat WhatsApp ya Kak.</p>""".encode()


# ---- pesanan dari aplikasi umum. Pengirimnya tidak login, jadi tiap isian diperiksa, jumlahnya dibatasi, dan jawabannya tidak pernah memuat catatan.
KOTA = {'grogot': 'Grogot', 'balikpapan': 'Balikpapan', 'samarinda': 'Samarinda', 'penajam': 'Penajam', 'batukajang': 'Batu Kajang', 'banjarmasin': 'Banjarmasin'}
MAKS_HARI, MAKS_NOMOR = 200, 6


def pesan(m):
    def teks(k, n, wajib=False):
        x = m.get(k, '')
        if not isinstance(x, str) or len(x) > n or (wajib and not x.strip()):
            raise Salah('invalid_argument')
        return ' '.join(''.join(c if c.isprintable() else ' ' for c in x).split())

    def cocok(k, pola):
        x = m.get(k, '')
        if not isinstance(x, str) or not re.fullmatch(pola, x):
            raise Salah('invalid_argument')
        return x

    def angka(k, a, b):
        x = m.get(k)
        if type(x) is not int or not a <= x <= b:
            raise Salah('invalid_argument')
        return x
    dari, ke = m.get('dari'), m.get('ke')
    if not isinstance(dari, str) or not isinstance(ke, str) or dari not in KOTA or ke not in KOTA or dari == ke:
        raise Salah('invalid_argument')
    try:
        d = date.fromisoformat(cocok('d', r'20\d\d-\d\d-\d\d'))
    except ValueError:
        raise Salah('invalid_argument')
    kini = datetime.now(WITA)
    if not -1 <= (d - kini.date()).days <= 400:
        raise Salah('invalid_argument')
    jam, krs, org, total = cocok('jam', r'[\d./]{4,11}'), cocok('krs', r'Menyusul|[1-3][A-C](, [1-3][A-C]){0,8}'), angka('org', 1, 9), angka('total', 1000, 20_000_000)
    nama, wa = teks('nama', 240, True), re.sub(r'\D', '', teks('wa', 24, True))
    hp = '0' + wa[2:] if wa.startswith('62') else '0' + wa if wa.startswith('8') else wa
    if not re.fullmatch(r'08\d{7,12}', hp):
        raise Salah('invalid_argument')
    # pengenalnya sama dengan pesan WhatsApp yang ditempel di Finance (tempelPesanan), jadi satu pesanan tidak masuk dua kali
    h = 5381
    u = '|'.join([dari, ke, d.isoformat(), jam, krs, m['nama'].strip(), wa]).encode('utf-16-le', 'surrogatepass')
    for i in range(0, len(u), 2):
        h = ((h * 33) ^ (u[i] | u[i + 1] << 8)) & 0xffffffff
    b36 = ''
    while h:
        h, s = divmod(h, 36); b36 = '0123456789abcdefghijklmnopqrstuvwxyz'[s] + b36
    r = {'id': 'wa' + b36, 't': 'in', 'kas': 'web', 'ord': 1, 'd': d.isoformat(), 'ref': 'WA-' + b36[-5:].upper(), 'name': nama, 'cat': '', 'amt': 0, 'tax': 0, 'fee': 0,
         'note': '%s ke %s, jam %s, kursi %s' % (KOTA[dari], KOTA[ke], jam, krs), 'total': total, 'dari': dari, 'ke': ke, 'via': 'speed' if m.get('via') == 'speed' else '', 'hp': hp,
         'cara': 'dp' if m.get('cara') == 'dp' else '', 'at': int(time.time() * 1000), 'asal': KOTA[dari], 'tuj': KOTA[ke], 'jam': jam, 'krs': krs, 'org': org,
         'lwt': teks('lwt', 80), 'jpt': teks('jpt', 400), 'trn': teks('trn', 400), 'bwn': teks('bwn', 120), 'peta': cocok('peta', r'(-?\d{1,3}\.\d{1,8},-?\d{1,3}\.\d{1,8})?')}
    if 'promo' in m:  # izin dikirimi info promo; halaman lama yang belum mengirimnya dianggap belum ditanya
        r['promo'] = 1 if m['promo'] == 1 else 0
    return masuk_web(r)


def masuk_web(r, foto=None):
    """satu pesanan dari aplikasi umum; False kalau sudah pernah masuk"""
    hp = r['hp']
    with KUNCI:
        for (i,) in db.execute("SELECT isi FROM dok WHERE jalur LIKE 'catatan/%' AND instr(isi, ?)", ('"%s":{' % r['id'],)):
            if json.loads(i).get('rows', {}).get(r['id']):
                return False
        jalur = 'catatan/pesan-' + datetime.now(WITA).strftime('%Y-%m-%d')
        ada = db.execute('SELECT isi FROM dok WHERE jalur=?', (jalur,)).fetchone()
        L = list(json.loads(ada[0]).get('rows', {}).values()) if ada else []
        if len(L) >= MAKS_HARI or sum(1 for q in L if q and q.get('hp') == hp) >= MAKS_NOMOR:
            raise Salah('quota_exceeded')
        if foto:
            r['fb'] = simpan_foto(foto)['kode']
        tulis('aplikasi', {'jalur': jalur, 'jenis': 'set', 'isi': {'rows': {r['id']: r}}})
    return True


def jastip(m):
    """permintaan jastip antar kota. Harganya belum ada (total 0); admin mengisinya sesuai ukuran barang"""
    def teks(k, n, wajib=True):
        x = m.get(k, '')
        if not isinstance(x, str) or len(x) > n or (wajib and not x.strip()):
            raise Salah('invalid_argument')
        return ' '.join(''.join(c if c.isprintable() else ' ' for c in x).split())

    def hp(k):
        n = re.sub(r'\D', '', teks(k, 24)); n = '0' + n[2:] if n.startswith('62') else '0' + n if n.startswith('8') else n
        if not re.fullmatch(r'08\d{7,12}', n):
            raise Salah('invalid_argument')
        return n
    dari, ke, no, peta = m.get('dari'), m.get('ke'), m.get('no'), m.get('peta', '')
    if not isinstance(dari, str) or not isinstance(ke, str) or dari not in KOTA or ke not in KOTA or dari == ke or not isinstance(no, str) or not re.fullmatch(r'[a-z0-9]{8,24}', no) or not isinstance(peta, str) or not re.fullmatch(r'(-?\d{1,3}\.\d{1,8},-?\d{1,3}\.\d{1,8})?', peta):
        raise Salah('invalid_argument')
    try:
        d = date.fromisoformat(teks('d', 10)); foto = base64.b64decode(m.get('foto') or '', validate=True)
    except (ValueError, TypeError):
        raise Salah('invalid_argument')
    if not 0 <= (d - datetime.now(WITA).date()).days <= 60 or not 100 < len(foto) <= MAKS_FOTO:
        raise Salah('invalid_argument')
    brg = teks('brg', 300)
    r = {'id': 'js' + no, 't': 'in', 'kas': 'web', 'ord': 1, 'jst': 1, 'd': d.isoformat(), 'ref': 'JS-' + no[-5:].upper(), 'name': teks('nama', 100), 'hp': hp('wa'), 'pnm': teks('pnm', 100), 'phn': hp('phn'), 'brg': brg,
         'cat': 'Jastip Express', 'amt': 0, 'tax': 0, 'fee': 0, 'total': 0, 'note': 'Jastip %s ke %s, %s' % (KOTA[dari], KOTA[ke], brg[:120]), 'dari': dari, 'ke': ke, 'asal': KOTA[dari], 'tuj': KOTA[ke],
         'jam': '', 'krs': '', 'org': 1, 'jpt': teks('jpt', 400), 'trn': teks('trn', 400), 'peta': peta, 'at': int(time.time() * 1000)}
    return masuk_web(r, foto)


# ---- mitra lepas: unit di luar armada tetap. Pintunya /lepas/. Dia sendiri yang menyalakan stand by (kota, tujuan, jam, kursi), wajib dengan foto unit
# yang baru diambil. Halaman pemesanan hanya menerima rute, jam, dan sisa kursi; nama, nomor, TNKB, dan fotonya hanya untuk owner dan admin.
# Pesanan tidak pernah langsung ke mitra: owner atau admin yang mengalihkannya. Di baris order: lps = akun mitra, lpa = waktu dialihkan, lpv = stand by yang mana,
# lpb = pembukuan sebelumnya, lpf = foto unitnya. Yang diisi mitra: lpj = siap atau tolak, lpw = waktunya, lpk = alasannya.
FOTO_JAM, HARI_LEPAS, MUAT = 6, 2, 6
SEWA = {'charter': ('CH', 'Carter'), 'private': ('PR', 'Private'), 'dadakan': ('DK', '')}
simpanan_lepas = (-1, [])
jawaban = lambda r: r.get('lpj') if (r.get('lpw') or 0) >= (r.get('lpa') or 0) else ''
berangkat = lambda a: datetime.fromisoformat('%sT%s:00+08:00' % (a['d'], a['jam'].replace('.', ':')))


def order_lepas():
    """(jalur, id, baris) semua order yang sedang atau pernah dialihkan; dibaca ulang hanya kalau catatannya berubah"""
    global simpanan_lepas
    with KUNCI:
        v = versi()
        if simpanan_lepas[0] != v:
            simpanan_lepas = v, [(j, id, r) for j, i in db.execute("SELECT jalur, isi FROM dok WHERE jalur LIKE 'catatan/%' AND instr(isi, '\"lps\":\"')").fetchall() for id, r in (json.loads(i).get('rows') or {}).items() if r and isinstance(r.get('lps'), str) and r['lps'] and r.get('lpa')]
        return simpanan_lepas[1]


def stand_by():
    """keadaan semua akun mitra lepas sekarang; stand by mati sendiri setelah jam berangkatnya lewat"""
    with KUNCI:
        A = db.execute("SELECT t.nama, l.isi FROM tamu t LEFT JOIN lepas l ON l.nama=t.nama WHERE t.peran='lepas' ORDER BY t.nama").fetchall(); O = order_lepas()
    H, kini = [], datetime.now(WITA)
    for nama, i in A:
        a = json.loads(i) if i else {}; nanti = bool(a.get('onat')) and berangkat(a) > kini; nyala = nanti and bool(a.get('on'))
        bawa = [r for _, _, r in O if nanti and r['lps'] == nama and r.get('lpv') == a.get('onat') and jawaban(r) != 'tolak']
        penuh = any(r.get('sew') in ('charter', 'private') for r in bawa)
        ke = next((r['ke'] for r in bawa if r.get('ke') in KOTA), '')
        H.append(dict(a, nama=nama, on=1 if nyala else 0, isi=sum(r.get('org') or 1 for r in bawa), kunci=ke, sisa=0 if penuh or not nyala else max(0, a['krs'] - sum(r.get('org') or 1 for r in bawa))))
    return H


def dadakan(lengkap=False):
    """jadwal dadakan untuk halaman pemesanan, tanpa keterangan siapa mitranya"""
    H = []
    for a in stand_by():
        for ke in ([a['kunci']] if a['kunci'] else a.get('tuj', [])) if a['sisa'] else []:
            if ke != a['kota']:
                q = {'id': hmac.new(SAMAR, ('%s|%s|%s' % (a['nama'], a['onat'], ke)).encode(), 'sha256').hexdigest()[:12], 'dari': a['kota'], 'ke': ke, 'd': a['d'], 'jam': a['jam'], 'sisa': a['sisa'], 'unit': a['unit']}
                H.append(dict(q, nama=a['nama']) if lengkap else q)
    return sorted(H, key=lambda q: (q['d'], q['jam'], q['id']))


def sewa(m):
    """pesanan jadwal dadakan, charter, dan private. Semuanya masuk ke Pesanan baru tanpa harga; admin atau owner yang mengonfirmasi"""
    def teks(k, n, wajib=True):
        x = m.get(k, '')
        if not isinstance(x, str) or len(x) > n or (wajib and not x.strip()):
            raise Salah('invalid_argument')
        return ' '.join(''.join(c if c.isprintable() else ' ' for c in x).split())
    jenis, no, org, peta = m.get('jenis'), m.get('no'), m.get('org'), m.get('peta', '')
    if not isinstance(jenis, str) or jenis not in SEWA or not isinstance(no, str) or not re.fullmatch(r'[a-z0-9]{8,24}', no) or type(org) is not int or not 1 <= org <= MUAT or not isinstance(peta, str) or not re.fullmatch(r'(-?\d{1,3}\.\d{1,8},-?\d{1,3}\.\d{1,8})?', peta):
        raise Salah('invalid_argument')
    wa = re.sub(r'\D', '', teks('wa', 24)); wa = '0' + wa[2:] if wa.startswith('62') else '0' + wa if wa.startswith('8') else wa
    if not re.fullmatch(r'08\d{7,12}', wa):
        raise Salah('invalid_argument')
    kini, dad, lma, lwt = datetime.now(WITA), '', '', ''
    if jenis == 'dadakan':
        q = next((q for q in dadakan(True) if q['id'] == m.get('dad')), None)
        if not q or q['sisa'] < org:  # mitranya baru saja mematikan stand by, atau kursinya terisi
            raise Salah('habis')
        dari, ke, d, jam, dad, lwt = q['dari'], q['ke'], q['d'], q['jam'], q['nama'], 'Jadwal dadakan'
    else:
        dari, ke, d, jam, lma = m.get('dari'), m.get('ke'), m.get('d'), m.get('jam'), teks('lma', 40)
        if not all(isinstance(x, str) for x in (dari, ke, d, jam)) or dari not in KOTA or ke not in KOTA or (dari == ke and jenis == 'private') or not re.fullmatch(r'20\d\d-\d\d-\d\d', d) or not re.fullmatch(r'([01]\d|2[0-3])\.[0-5]\d', jam):
            raise Salah('invalid_argument')
        try:
            if not 0 <= (date.fromisoformat(d) - kini.date()).days <= 90 or berangkat({'d': d, 'jam': jam}) < kini:
                raise Salah('invalid_argument')
        except ValueError:
            raise Salah('invalid_argument')
    awal, cat = SEWA[jenis]
    r = {'id': 'sw' + no, 't': 'in', 'kas': 'web', 'ord': 1, 'sew': jenis, 'd': d, 'ref': awal + '-' + no[-5:].upper(), 'name': teks('nama', 100), 'hp': wa, 'cat': cat, 'amt': 0, 'tax': 0, 'fee': 0, 'total': 0,
         'note': '%s ke %s, jam %s%s' % (KOTA[dari], KOTA[ke], jam, '' if jenis == 'dadakan' else ', %s %s' % (jenis, lma.lower())), 'dari': dari, 'ke': ke, 'asal': KOTA[dari], 'tuj': KOTA[ke], 'jam': jam, 'krs': '', 'org': org,
         'lwt': lwt, 'lma': lma, 'dad': dad, 'jpt': teks('jpt', 400), 'trn': teks('trn', 400), 'ctt': teks('ctt', 300, False), 'peta': peta, 'at': int(time.time() * 1000)}
    return masuk_web(r)


def baca_lepas(nama):
    a = next((q for q in stand_by() if q['nama'] == nama), {}); hari, A, B = datetime.now(WITA).date(), [], []
    teks, lama = lambda x: x if isinstance(x, str) else '', (hari - timedelta(days=1)).isoformat()
    for _, id, r in order_lepas():
        if r['lps'] != nama or r.get('kas') or jawaban(r) == 'tolak':
            continue
        siap, amt, total, fee = jawaban(r) == 'siap', *angka_baris(r, 'amt', 'total', 'fee')
        q = {'id': id, 'asal': teks(r.get('asal')), 'tuj': teks(r.get('tuj')), 'd': teks(r.get('d')), 'jam': teks(r.get('jam')), 'org': r.get('org') or 1, 'sew': teks(r.get('sew')), 'lma': teks(r.get('lma')), 'fee': fee, 'siap': 1 if siap else 0, 'lpa': r['lpa']}
        if q['d'] < lama:  # yang sudah lewat tinggal rute dan tanggalnya
            if siap:
                B.append(q)
            continue
        q.update({k: teks(r.get(k)) for k in ('krs', 'jpt', 'trn', 'bwn', 'ctt')}, nama=teks(r.get('name')), sisa=max(0, total - amt))
        if siap:  # nomor dan titik petanya terbuka setelah disanggupi
            q.update(hp=teks(r.get('hp')), peta=teks(r.get('peta')))
        A.append(q)
    return {'nama': nama, 'kini': int(time.time() * 1000), 'foto_jam': FOTO_JAM, 'aku': {k: x for k, x in a.items() if k != 'fpl'}, 'order': sorted(A, key=lambda q: (q['d'], q['jam'])), 'lewat': sorted(B, key=lambda q: (q['d'], q['jam']), reverse=True)[:60]}


def isi_lepas(nama):
    a = db.execute('SELECT isi FROM lepas WHERE nama=?', (nama,)).fetchone()
    return json.loads(a[0]) if a else {}


def simpan_lepas(nama, a):
    db.execute('INSERT INTO lepas VALUES(?,?) ON CONFLICT(nama) DO UPDATE SET isi=excluded.isi', (nama, json.dumps(a, ensure_ascii=False)))


def atur_stand_by(nama, m):
    if m.get('aksi') == 'off':
        with KUNCI:
            a = isi_lepas(nama)
            if a.get('on'):
                simpan_lepas(nama, dict(a, on=0))
        return baca_lepas(nama)

    def teks(k, n):
        x = m.get(k)
        x = ' '.join(''.join(c if c.isprintable() else ' ' for c in x).split()) if isinstance(x, str) else ''
        if not x or len(x) > n:
            raise Salah('invalid_argument')
        return x
    hp, tnkb, tuj, krs, kini = re.sub(r'\D', '', teks('hp', 24)), re.sub(r'[^A-Z0-9]', '', teks('tnkb', 16).upper()), m.get('tuj'), m.get('krs'), datetime.now(WITA)
    hp = '0' + hp[2:] if hp.startswith('62') else '0' + hp if hp.startswith('8') else hp; q = re.fullmatch(r'([A-Z]{1,2})(\d{1,4})([A-Z]{0,3})', tnkb)
    if m.get('aksi') != 'on' or not re.fullmatch(r'08\d{7,12}', hp) or not q or not isinstance(tuj, list) or not 1 <= len(tuj) <= 5 or type(krs) is not int or not 1 <= krs <= MUAT:
        raise Salah('invalid_argument')
    b = {'nm': teks('nm', 40), 'hp': hp, 'unit': teks('unit', 40), 'tnkb': ' '.join(x for x in q.groups() if x), 'kota': m.get('kota'), 'tuj': [k for k in KOTA if k in tuj], 'd': teks('d', 10), 'jam': teks('jam', 5), 'krs': krs}
    if b['kota'] not in KOTA or b['kota'] in b['tuj'] or len(b['tuj']) != len(tuj) or not re.fullmatch(r'20\d\d-\d\d-\d\d', b['d']) or not re.fullmatch(r'([01]\d|2[0-3])\.[0-5]\d', b['jam']):
        raise Salah('invalid_argument')
    try:
        if not 0 <= (date.fromisoformat(b['d']) - kini.date()).days <= HARI_LEPAS or berangkat(b) <= kini:
            raise Salah('jam_lewat')
    except ValueError:
        raise Salah('invalid_argument')
    with KUNCI:
        a, s = isi_lepas(nama), next((q for q in stand_by() if q['nama'] == nama), {'on': 0, 'isi': 0})
        sama = bool(a.get('onat')) and all(a.get(k) == b[k] for k in ('kota', 'd', 'jam'))
        if s['isi'] and (krs < s['isi'] or (s['kunci'] and s['kunci'] not in b['tuj']) if sama else s['on']):
            raise Salah('ada_order')
        # fotonya harus baru. Yang sedang nyala boleh mengubah kursi tanpa foto ulang, tapi satu foto hanya untuk satu TNKB
        if not a.get('foto') or not s['on'] and time.time() * 1000 - a.get('fat', 0) > FOTO_JAM * 3600000 or a.get('fpl', [a['foto'], b['tnkb']]) == [a['foto'], a.get('tnkb')] and a.get('tnkb') != b['tnkb']:
            raise Salah('tanpa_foto')
        simpan_lepas(nama, dict(a, **b, on=1, onat=a['onat'] if sama else int(time.time() * 1000), fpl=[a['foto'], b['tnkb']]))
    return baca_lepas(nama)


def foto_unit(nama, b):
    """foto unit dari kamera HP mitra; waktunya memakai jam server, bukan jam HP"""
    k = simpan_foto(b)
    with KUNCI:
        simpan_lepas(nama, dict(isi_lepas(nama), foto=k['kode'], fat=int(time.time() * 1000)))
    return k


def jawab_lepas(nama, m):
    jawab, ket = m.get('jawab'), ' '.join(str(m.get('ket') or '').split())
    if jawab not in ('siap', 'tolak') or len(ket) > 80 or (jawab == 'tolak' and not ket):
        raise Salah('invalid_argument')
    with KUNCI:
        q = next(((j, r) for j, id, r in order_lepas() if id == m.get('id') and r['lps'] == nama and not r.get('kas')), None)
        # sudah ditarik atau dialihkan ulang sejak dilihat mitra
        if not q or q[1]['lpa'] != m.get('lpa') or str(q[1].get('d')) < (datetime.now(WITA).date() - timedelta(days=1)).isoformat() or jawaban(q[1]) == 'tolak' != jawab:
            raise Salah('berubah')
        if jawaban(q[1]) != jawab:
            tulis('lepas-' + nama, {'jalur': q[0], 'jenis': 'update', 'isi': {'rows': {m['id']: {'lpj': jawab, 'lpw': max(int(time.time() * 1000), int(q[1]['lpa'])), 'lpk': ket}}}}); kabarkan('sanggup' if jawab == 'siap' else 'takbisa')
    return baca_lepas(nama)


# ---- notifikasi HP (Web Push). Isinya kosong: HP hanya diberi tahu ada pesanan, data pemesan tidak lewat Google atau Apple.
KIRIM_KE = re.compile(r'https://((?:fcm|jmt17)\.googleapis\.com|(?:[a-z0-9-]+\.)*push\.apple\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)(/[\x21-\x7e]{1,900})')
PEM, ALAMAT = os.path.join(DATA, 'notif.pem'), 'https://paserexpress.web.id'
b64 = lambda b: base64.urlsafe_b64encode(b).rstrip(b'=').decode()
terakhir = {}  # jenis -> kapan terakhir didorong
KABAR = {}  # alamat HP -> {'baru': {jenis: waktu}, 'akhir': jenis}; dibaca HP itu sendiri lewat /kabar


def openssl(*a, masuk=None):
    return subprocess.run(['openssl', *a], input=masuk, capture_output=True, check=True, timeout=10).stdout


def kunci_notif():
    with KUNCI:
        if not os.path.exists(PEM):
            openssl('ecparam', '-name', 'prime256v1', '-genkey', '-noout', '-out', PEM + '.baru'); os.chmod(PEM + '.baru', 0o600); os.replace(PEM + '.baru', PEM)
    return b64(openssl('ec', '-in', PEM, '-pubout', '-outform', 'DER')[-65:])


def izin(tuan):
    kunci = kunci_notif()
    isi = b64(b'{"typ":"JWT","alg":"ES256"}') + '.' + b64(json.dumps({'aud': 'https://' + tuan, 'exp': int(time.time()) + 43200, 'sub': ALAMAT}).encode())
    s = openssl('dgst', '-sha256', '-sign', PEM, masuk=isi.encode()); p = 2; o = b''
    for _ in range(2):  # tanda tangan DER jadi dua angka 32 byte
        n = s[p + 1]; o += s[p + 2:p + 2 + n].lstrip(b'\0').rjust(32, b'\0'); p += 2 + n
    return 'vapid t=%s.%s, k=%s' % (isi, b64(o), kunci)


def dorong(alamat):
    tuan, jalan = KIRIM_KE.fullmatch(alamat).groups()
    c = http.client.HTTPSConnection(tuan, timeout=10)
    try:
        c.request('POST', jalan, b'', {'Authorization': izin(tuan), 'TTL': '43200', 'Urgency': 'high', 'Content-Length': '0'})
        return c.getresponse().status
    finally:
        c.close()


def beri_tahu(hanya=None, jenis='pesanan', kurir=''):
    """hasil: berapa HP yang menerima, berapa yang gagal"""
    with KUNCI:
        # permintaan hapus dan peringatan banyak catatan terhapus hanya untuk owner, paket antar hanya untuk kurir yang membawanya, order alihan hanya untuk mitra lepasnya, sisanya untuk owner dan admin
        L = [a for a, n in db.execute('SELECT alamat, siapa FROM notif').fetchall() if (n == 'kurir-' + kurir if jenis == 'antar' else n == 'lepas-' + kurir if jenis in ('lepas', 'tarik') else not n.startswith(('kurir-', 'lepas-', 'admin-') if jenis in ('hapus', 'terhapus') else ('kurir-', 'lepas-')))] if hanya is None else [hanya]
        for a in L:
            q = KABAR.setdefault(a, {'baru': {}}); q['baru'][jenis] = time.time(); q['akhir'] = jenis
    ya = 0
    for a in L:
        try:
            k = dorong(a)
        except Exception as e:
            k = type(e).__name__
        if k in (404, 410):  # izinnya sudah dicabut di HP itu
            with KUNCI:
                db.execute('DELETE FROM notif WHERE alamat=?', (a,)); KABAR.pop(a, None)
        elif k not in (200, 201, 202, 204):
            print('notifikasi gagal:', k, file=sys.stderr, flush=True)
        else:
            ya += 1
    return {'sampai': ya, 'gagal': len(L) - ya}


def kabarkan(jenis='pesanan', kurir=''):
    # yang sejenis dan datang berdekatan cukup satu notifikasi
    if time.monotonic() - terakhir.get(jenis + kurir, -9e9) > 8:
        terakhir[jenis + kurir] = time.monotonic(); threading.Thread(target=beri_tahu, args=(None, jenis, kurir), daemon=True).start()


def jenis_kabar(m):
    """HP bertanya dorongan tadi soal apa. Pintunya tanpa login karena halamannya sedang tertutup; kuncinya alamat HP itu sendiri, dan jawabannya hanya jenis."""
    a = m.get('alamat')
    with KUNCI:
        q = KABAR.get(a) if isinstance(a, str) else None
        if not q:
            return {'jenis': []}
        L = [j for j, t in q['baru'].items() if time.time() - t < 43200]; q['baru'] = {}
        return {'jenis': L or [q['akhir']]}


def atur_notif(siapa, m):
    a, aksi = m.get('alamat'), m.get('aksi')
    if not isinstance(a, str) or not KIRIM_KE.fullmatch(a) or aksi not in ('tambah', 'hapus', 'coba'):
        raise Salah('invalid_argument')
    if aksi == 'coba':
        return beri_tahu(a, 'coba')
    with KUNCI:
        db.execute('DELETE FROM notif WHERE alamat=?', (a,))
        if aksi == 'hapus':
            KABAR.pop(a, None)
        if aksi == 'tambah':
            db.execute('INSERT INTO notif VALUES(?,?,?)', (a, siapa, datetime.now(WITA).isoformat(timespec='seconds')))
            db.execute('DELETE FROM notif WHERE alamat NOT IN (SELECT alamat FROM notif ORDER BY waktu DESC, rowid DESC LIMIT 100)')
    return {'ok': 1}


def baca(sejak, lahir):
    with KUNCI:
        v = versi()
        if lahir != LAHIR or sejak > v:
            sejak = -1
        D = [] if sejak == v else db.execute('SELECT jalur, isi, v FROM dok WHERE v>?', (sejak,)).fetchall()
    return {'lahir': LAHIR, 'v': v, 'semua': sejak < 0, 'dok': [{'jalur': j, 'isi': json.loads(i), 'v': w} for j, i, w in D]}


def unduhan():
    with KUNCI:
        D = db.execute("SELECT isi FROM dok WHERE jalur LIKE 'catatan/%'").fetchall()
    R = {k: r for (i,) in D for k, r in json.loads(i).get('rows', {}).items() if r}
    # tanda di depan rumus supaya isian orang tidak dijalankan Excel
    aman = lambda x: "'" + str(x) if re.match(r'[=+\-@\t\r]', str(x or '')) else str(x or '')
    o = io.StringIO(); w = csv.writer(o, delimiter=';')
    w.writerow(['Tanggal', 'Jenis', 'ID', 'Nama', 'Kategori', 'Jumlah', 'Pajak', 'Biaya', 'Bersih', 'Tagihan', 'Keterangan', 'WhatsApp', 'Bagian', 'Lewat mitra', 'Kas persen', 'Mitra persen', 'Gerakan kas'])
    # daftar customer diunduh sendiri dari Laporan, Customer
    for r in sorted((r for r in R.values() if r.get('kas') not in ('kontak', 'web', 'koin')), key=lambda r: (str(r.get('d')), r.get('at') or 0)):
        a, p, b = (r.get(k) or 0 for k in ('amt', 'tax', 'fee'))
        w.writerow([r.get('d'), 'Masuk' if r.get('t') == 'in' else 'Keluar', aman(r.get('ref')), aman(r.get('name')), aman(r.get('cat')), a, p, b, a - p - b, r.get('total') or 0, aman(r.get('note')), aman(r.get('hp')), aman(r.get('bk')), 'ya' if r.get('mt') else '', r.get('sk') or 0, r.get('sm') or 0, aman(r.get('mod') or r.get('kas'))])
    return ('\ufeff' + o.getvalue()).encode()


# ---- akun investor dan mitra. Pintunya terpisah (/mitra/) dan hanya bisa membaca: tidak ada jalur tulis di sana.
# Yang dikirim disaring di sini, jadi nama, nomor, dan alamat penumpang tidak pernah sampai ke HP mereka.
PERAN = ('admin', 'kurir', 'lepas', 'investor', 'hitam', 'silver')
pintu_untuk = lambda peran: peran if peran in ('admin', 'kurir', 'lepas') else 'mitra'
SESI_HARI = 30
acak_kunci = threading.Lock()
sekarang = lambda: datetime.now(WITA).isoformat(timespec='seconds')
sidik = lambda t: hashlib.sha256(t.encode()).hexdigest()


def peras(sandi, garam):
    with acak_kunci:  # satu per satu, supaya banyak percobaan tidak menghabiskan memori server
        return hashlib.scrypt(sandi.encode(), salt=garam, n=2 ** 14, r=8, p=1, dklen=32)


def daftar_tamu():
    with KUNCI:
        return {'akun': [{'nama': n, 'peran': p, 'dibuat': d, 'masuk': m} for n, p, d, m in db.execute('SELECT nama, peran, dibuat, masuk FROM tamu ORDER BY peran, nama')]}


def atur_tamu(m):
    aksi, nama, peran = m.get('aksi'), m.get('nama'), m.get('peran')
    if aksi not in ('tambah', 'sandi', 'hapus') or not isinstance(nama, str) or not re.fullmatch(r'[a-z0-9]{2,20}', nama) or (aksi == 'tambah' and peran not in PERAN):
        raise Salah('invalid_argument')
    sandi = '-'.join(''.join(secrets.choice('abcdefghjkmnpqrstuvwxyz23456789') for _ in range(4)) for _ in range(3))
    garam = os.urandom(16); kunci = b'' if aksi == 'hapus' else peras(sandi, garam)
    with KUNCI:
        ada = db.execute('SELECT 1 FROM tamu WHERE nama=?', (nama,)).fetchone()
        if aksi == 'tambah':
            if ada:
                raise Salah('already_exists')
            if db.execute('SELECT COUNT(*) FROM tamu').fetchone()[0] >= 50:
                raise Salah('quota_exceeded')
            db.execute('INSERT INTO tamu(nama, peran, garam, kunci, dibuat) VALUES(?,?,?,?,?)', (nama, peran, garam, kunci, sekarang()))
        elif not ada:
            raise Salah('invalid_argument')
        else:  # ganti sandi dan hapus sama-sama mengeluarkan HP yang masih masuk
            db.execute('DELETE FROM sesi WHERE nama=?', (nama,)); db.execute('DELETE FROM notif WHERE siapa IN (?,?,?)', ('admin-' + nama, 'kurir-' + nama, 'lepas-' + nama))
            if aksi == 'hapus':
                db.execute('DELETE FROM lepas WHERE nama=?', (nama,))
                db.execute('DELETE FROM tamu WHERE nama=?', (nama,))
            else:
                db.execute('UPDATE tamu SET garam=?, kunci=? WHERE nama=?', (garam, kunci, nama))
    return dict(daftar_tamu(), **({} if aksi == 'hapus' else {'sandi': sandi, 'nama': nama}))


def masuk_tamu(m, pintu):
    nama, sandi = m.get('nama'), m.get('sandi')
    if not isinstance(nama, str) or not isinstance(sandi, str) or len(nama) > 40 or len(sandi) > 80:
        raise Salah('invalid_argument')
    nama = nama.strip().lower(); sandi = re.sub(r'[^a-z0-9]', '', sandi.lower()); sandi = '-'.join(sandi[i:i + 4] for i in range(0, len(sandi), 4))
    with KUNCI:
        a = db.execute('SELECT garam, kunci, peran FROM tamu WHERE nama=?', (nama,)).fetchone()
    # nama yang tidak ada tetap dihitung, jadi lamanya jawaban tidak membocorkan nama akun
    cocok = hmac.compare_digest(peras(sandi, a[0] if a else b'0' * 16), a[1] if a else b'0' * 32)
    if not a or not cocok:
        raise Salah('not_granted')
    if pintu_untuk(a[2]) != pintu:  # sandinya benar, pintunya yang lain
        e = Salah('pintu_lain'); e.pintu = pintu_untuk(a[2]); raise e
    t = secrets.token_urlsafe(32)
    with KUNCI:
        if not db.execute('SELECT 1 FROM tamu WHERE nama=? AND kunci=?', (nama, a[1])).fetchone():
            raise Salah('not_granted')
        db.execute('DELETE FROM sesi WHERE sampai<?', (int(time.time()),))
        db.execute('INSERT INTO sesi VALUES(?,?,?)', (sidik(t), nama, int(time.time()) + SESI_HARI * 86400))
        db.execute('DELETE FROM sesi WHERE nama=? AND k NOT IN (SELECT k FROM sesi WHERE nama=? ORDER BY sampai DESC, rowid DESC LIMIT 5)', (nama, nama))
        db.execute('UPDATE tamu SET masuk=? WHERE nama=?', (sekarang(), nama))
    return t


def bagian(r):
    """bagian usaha sebuah baris; sama dengan buku() di halaman Finance"""
    return r.get('bk') or ('paket' if r.get('pkt') or re.match(r'(NON )?COD |TRANSIT|Paket ', str(r.get('cat') or '')) else 'umum')


def saring(id, r, peran):
    """satu baris versi investor atau mitra; None kalau bukan haknya. Yang tidak disebut di sini tidak ikut terkirim."""
    if not isinstance(r, dict) or r.get('kas') in ('kontak', 'web') or r.get('t') not in ('in', 'out', 'info'):
        return None
    if peran != 'investor' and r.get('bk') != peran:
        return None
    angka = lambda x: x if type(x) in (int, float) else 0
    teks = lambda x, n=60: x[:n] if isinstance(x, str) else ''
    o = {'id': hmac.new(SAMAR, str(id).encode(), 'sha256').hexdigest()[:16], 't': r['t'], 'd': teks(r.get('d'), 10), 'at': angka(r.get('at')), 'cat': teks(r.get('cat')), 'bk': bagian(r), 'ref': '', 'note': ''}
    for k in ('amt', 'tax', 'fee', 'total', 'sk', 'sm', 'mt'):
        o[k] = angka(r.get(k))
    for k in ('kas', 'mod'):
        if r.get(k):
            o[k] = teks(r[k], 12)
    if r.get('kas') == 'koin':
        o.update({k: angka(r.get(k)) for k in ('tp', 'bn', 'pk')})
    if r.get('pkt'):
        o.update(pkt=1, cod=angka(r.get('cod')))
    if r.get('ord'):
        o.update(ord=1, asal=teks(r.get('asal'), 30), tuj=teks(r.get('tuj'), 30), org=angka(r.get('org')))
    if isinstance(r.get('by'), list):
        o['by'] = [[q[0][:10], q[1]] for q in r['by'] if isinstance(q, list) and len(q) > 1 and isinstance(q[0], str) and type(q[1]) in (int, float)]
    # keterangan pengeluaran dan kas hanya untuk mitra unit itu sendiri; pemasukan selalu tanpa nama
    sendiri = peran != 'investor' and (r['t'] == 'out' or r.get('kas'))
    o['name'] = o['asal'] + ' ke ' + o['tuj'] if o.get('asal') and o.get('tuj') else teks(r.get('name')) if sendiri or r.get('kas') else o['cat']
    if sendiri:
        o['note'] = teks(r.get('note'), 120)
    return o


def baca_tamu(nama, peran, sejak, lahir):
    with KUNCI:
        v = versi(); D = db.execute('SELECT jalur, isi FROM dok').fetchall() if lahir != LAHIR or sejak != v else []
    o = {'lahir': LAHIR, 'v': v, 'semua': bool(D), 'nama': nama, 'peran': peran, 'dok': []}
    if D or lahir != LAHIR:
        P, R = aturan()[1], {}
        for j, i in D:
            i = json.loads(i)
            if j == 'atur/utama':
                pass
            else:
                for id, r in (i.get('rows') or {}).items():
                    x = saring(id, r, peran)
                    if x:
                        R[x['id']] = x
        boleh = ['hitam', 'silver'] if peran == 'investor' else [peran]
        o['dok'] = [{'jalur': 'atur/utama', 'v': v, 'isi': {'paket': {u + k: P[u + k] for u in boleh for k in ('_nama', '_kas', '_mitra') if u + k in P}}}, {'jalur': 'catatan/tamu', 'v': v, 'isi': {'rows': R}}]
    return o


# ---- admin input. Pintunya /admin/: boleh mengisi order, paket, dan catatan sendiri; laba, bagi hasil, modal, dan pengaturan tidak pernah dikirim.
# Tiap pekerjaan dicatat di tabel kerja, jadi KPI dihitung server dan tidak bisa diisi sendiri.
PAKET = {'ong': 10000, 'ant': 5000, 'rek': '', 'batas': '', 'hitam_nama': 'Reborn Hitam', 'hitam_kas': 100, 'hitam_mitra': 0, 'silver_nama': 'Reborn Silver', 'silver_kas': 10, 'silver_mitra': 45}
PAKET_ADMIN = ('kira', 'ong', 'ant', 'ong_random', 'ong_kec', 'rek', 'rek_pe', 'qris', 'kurir', 'batas', 'jam', 'antar', 'hitam_nama', 'silver_nama', 'kpi_order', 'kpi_paket', 'kpi_menit')
BOLEH_TEKS = {'fbx': 460, 'gab': 40, 'd': 10, 'ref': 60, 'name': 240, 'cat': 80, 'note': 600, 'hp': 20, 'asal': 80, 'tuj': 80, 'jam': 20, 'krs': 80, 'lwt': 120, 'jpt': 400, 'trn': 400, 'bwn': 200, 'peta': 60, 'cara': 20, 'ke': 40, 'dari': 40, 'via': 20, 'bk': 10, 'wil': 20, 'kur': 20, 'mha': 80, 'alm': 400, 'kra': 20, 'fb': 22, 'ft': 22, 'fk': 22, 'pnm': 240, 'phn': 20, 'brg': 300, 'sew': 10, 'lma': 40, 'ctt': 300, 'dad': 20, 'lps': 20, 'lpb': 10, 'lpf': 22}
BOLEH_ANGKA = ('amt', 'tax', 'fee', 'total', 'mt', 'cod', 'kg', 'ong', 'ant', 'tagih', 'tiba', 'beres', 'setor', 'trf', 'org', 'at', 'mh', 'srh', 'tns', 'lpa', 'lpv', 'tbg', 'bks', 'amb', 'kir', 'sct', 'kbt', 'gbc')
MULAI_JAM = 7  # pesanan yang datang jam 21.00 sampai 07.00 dihitung menunggu sejak 07.00


def untuk_admin(r, nama):
    """satu baris versi admin; None kalau bukan urusannya"""
    if not isinstance(r, dict) or r.get('mod') or r.get('kas') not in (None, '', 'web') or r.get('t') not in ('in', 'out'):
        return None
    if not (r.get('ord') or r.get('pkt') or r.get('kas') == 'web' or r.get('oleh') == nama):
        return None
    o = {k: x for k, x in r.items() if k not in ('sk', 'sm', 'contoh')}
    if r.get('ord'):
        o.update({k: 0 for k in ('sk', 'sm', 'fee') if k in r})
    return o


def aturan():
    with KUNCI:
        a = db.execute("SELECT isi FROM dok WHERE jalur='atur/utama'").fetchone()
    a = json.loads(a[0]) if a else {}
    return a, dict(PAKET, **(a.get('paket') if isinstance(a.get('paket'), dict) else {}))


def isi_admin(jalur, isi, nama):
    if jalur == 'atur/utama':
        P = isi.get('paket') if isinstance(isi.get('paket'), dict) else {}
        return dict({k: isi[k] for k in ('masuk', 'keluar') if k in isi}, paket={k: P[k] for k in PAKET_ADMIN if k in P})
    R = {id: untuk_admin(r, nama) for id, r in (isi.get('rows') or {}).items()}
    return {'rows': {id: r for id, r in R.items() if r}}


def rapikan(b):
    """isian admin: hanya kolom yang dikenal, dengan jenis dan ukuran yang wajar"""
    if not isinstance(b, dict) or b.get('t') not in ('in', 'out'):
        raise Salah('invalid_argument')
    o = {'t': b['t']}
    for k, n in BOLEH_TEKS.items():
        if k in b:
            if not isinstance(b[k], str) or len(b[k]) > n or k in ('fb', 'ft', 'fk', 'lpf') and b[k] and not KODE_FOTO.fullmatch(b[k]) or k == 'fbx' and b[k] and not BANYAK_FOTO.fullmatch(b[k]):
                raise Salah('invalid_argument')
            o[k] = b[k]
    for k in BOLEH_ANGKA:
        if k in b:
            if type(b[k]) not in (int, float) or not math.isfinite(b[k]) or not 0 <= b[k] <= (1e13 if k in ('at', 'tagih', 'tiba', 'beres', 'setor', 'mh', 'srh', 'tns', 'lpa', 'lpv', 'tbg', 'bks', 'amb', 'sct', 'kbt') else 1e9):
                raise Salah('invalid_argument')
            o[k] = b[k]
    for k in ('ord', 'pkt', 'jst'):
        if b.get(k):
            o[k] = 1
    if b.get('promo') in (0, 1):
        o['promo'] = int(b['promo'])
    if 'by' in b:
        L = b['by']
        if not isinstance(L, list) or len(L) > 60 or not all(isinstance(q, list) and len(q) == 2 and isinstance(q[0], str) and re.fullmatch(r'20\d\d-\d\d-\d\d', q[0]) and type(q[1]) in (int, float) and 0 <= q[1] <= 1e9 for q in L):
            raise Salah('invalid_argument')
        o['by'] = L
    if not re.fullmatch(r'20\d\d-\d\d-\d\d', o.get('d', '')) or o.get('bk', '') not in ('', 'paket', 'hitam', 'silver', 'fee', 'umum'):
        raise Salah('invalid_argument')
    if b.get('kas') not in (None, '', 'web'):
        raise Salah('invalid_argument')
    return o


def lama_terima(at, kini):
    """menit dari pesanan masuk sampai diterima; malam tidak dihitung"""
    a = datetime.fromtimestamp(at / 1000, WITA)
    if a.hour >= 21 or a.hour < MULAI_JAM:
        a = (a + timedelta(days=1 if a.hour >= 21 else 0)).replace(hour=MULAI_JAM, minute=0, second=0, microsecond=0)
    return max(0.0, (kini - a).total_seconds() / 60)


def tulis_admin(nama, m):
    """Yang bukan haknya diabaikan, lalu isi yang benar dikirim balik ke HP admin."""
    jalur, isi = m.get('jalur'), m.get('isi')
    if not isinstance(jalur, str) or not JALUR.match(jalur) or not jalur.startswith('catatan/') or not isinstance(isi, dict) or not isinstance(isi.get('rows'), dict) or len(isi['rows']) > 400:
        raise Salah('invalid_argument')
    siapa, kini = 'admin-' + nama, datetime.now(WITA)
    W, K = {}, []
    with KUNCI:
        for j, i in db.execute("SELECT jalur, isi FROM dok WHERE jalur LIKE 'catatan/%'"):
            for id, r in (json.loads(i).get('rows') or {}).items():
                if r:
                    W[id] = (j, r)
        P = aturan()[1]
        for id, b in isi['rows'].items():
            if not re.fullmatch(r'[A-Za-z0-9-]{1,60}', id):
                raise Salah('invalid_argument')
            j, lama = W.get(id, (jalur, None))
            boleh = lama and untuk_admin(lama, nama)
            if j != jalur or (lama and not boleh) or (b is None and not lama):
                continue
            if b is None:  # admin hanya bisa menolak pesanan aplikasi. Catatan lain dihapus owner lewat permintaan (mh = waktu diminta, mha = alasannya)
                if lama.get('kas') == 'web':
                    K.append((id, None, [('tolak', 0)]))
                continue
            n, kerja = rapikan(b), []
            if lama:
                for k in ('at', 'ord', 'pkt', 't') + (('amt', 'by', 'beres') if bulat(b.get('kn')) != bulat(lama.get('kn')) else ()):
                    n.pop(k, None)
                if lama.get('kn'):
                    n['kn'] = lama['kn']
                if lama.get('ord'):
                    n.pop('fee', None)
                if lama.get('kas') == 'web':
                    if b.get('kas') == 'web':
                        continue
                    n.update(kas='', oleh=nama); kerja.append(('terima', round(lama_terima(lama.get('at') or 0, kini), 1)))
                if n.get('bk', '') != (lama.get('bk') or ''):
                    n.update(bagi(n.get('bk', ''), P))
            else:
                n.update(bagi(n.get('bk', ''), P)); n.update(id=id, oleh=nama, at=min(n.get('at') or 9e15, int(time.time() * 1000)))
                if n.get('ord'):
                    n['fee'] = 0
                if b.get('kas') == 'web':  # hanya untuk mengurungkan Tolak
                    if not db.execute("SELECT 1 FROM kerja WHERE siapa=? AND id=? AND jenis='tolak'", (nama, id)).fetchone():
                        continue
                    n['kas'] = 'web'; n.pop('oleh')
                    K.append((id, n, [('batal-tolak', 0)])); continue
                kerja.append(('order' if n.get('ord') else 'paket' if n.get('pkt') else 'catat', 0))
            jadi = gabung(lama or {}, n)
            if lama and jadi == lama:
                continue
            if jadi.get('mh') and not (lama or {}).get('mh'):
                kerja.append(('minta', 0))
            if (jadi.get('ord') or jadi.get('pkt')) and not (lama and all(jadi.get(k) == lama.get(k) for k in set(jadi) | set(lama) if k not in ('mh', 'mha', 'kbt', 'fb', 'fbx', 'ft', 'fk'))):
                a, z = (lama or {}).get('amt') or 0, jadi.get('amt') or 0
                if z != a:
                    kerja.append(('bayar' if z > a else 'koreksi', abs(z - a)))
                for k in ('tagih', 'tiba', 'beres'):
                    if jadi.get(k) and not (lama or {}).get(k):
                        kerja.append((k, 0))
                if not kerja:
                    kerja.append(('ubah', 0))
            K.append((id, n, kerja))
        h = tulis(siapa, {'jalur': jalur, 'jenis': 'set', 'isi': {'rows': {id: n for id, n, _ in K}}})
        for id, _, kerja in K:
            for jenis, nilai in kerja:
                # tombol Urungkan sesaat setelah mencatat uang bukan koreksi
                if jenis == 'koreksi':
                    q = db.execute("SELECT n FROM kerja WHERE siapa=? AND id=? AND jenis='bayar' AND nilai=? AND waktu>? ORDER BY n DESC", (nama, id, nilai, (kini - timedelta(seconds=30)).isoformat(timespec='seconds'))).fetchone()
                    if q:
                        db.execute('DELETE FROM kerja WHERE n=?', q); continue
                if jenis == 'batal-tolak':
                    db.execute("DELETE FROM kerja WHERE siapa=? AND id=? AND jenis='tolak'", (nama, id)); continue
                db.execute('INSERT INTO kerja(waktu, siapa, jenis, id, nilai) VALUES(?,?,?,?,?)', (kini.isoformat(timespec='seconds'), nama, jenis, id, nilai))
    if any(jenis == 'minta' for _, _, kerja in K for jenis, _ in kerja):
        kabarkan('hapus')
    return {'v': h['v'], 'isi': isi_admin(jalur, h['isi'], nama)}


# ---- kurir antar. Pintunya /kurir/: hanya paket yang diserahkan ke akunnya, tanpa harga COD, laba, atau paket orang lain.
# Paket yang diminta diantar langsung tampil di semua akun kurir (tunggu) sampai salah satu mengambilnya atau admin menyerahkannya.
# Di baris paket: alm = alamat, kra = akun kurir, srh = waktu diserahkan. Yang diisi kurir: smp = waktu sampai, bcr = cara bayar,
# fa = foto bukti antar (wajib), tn = tunai yang dia terima (tns = waktu disetor ke kantor), ggt dan gga = waktu dan alasan belum berhasil.
BATAL_MENIT = 15
KECAMATAN = ('longikis', 'longkali', 'kuaro', 'batuengau', 'batusopang')
wilayah = lambda r: r['wil'] if isinstance(r.get('wil'), str) and r['wil'] else 'kuaro' if 'KECAMATAN' in str(r.get('cat')).upper() else 'random' if 'RANDOM' in str(r.get('cat')).upper() else 'grogot'


def minta_antar(r):
    """0 = bukan urusan kurir, 1 = minta diantar tapi belum tiba di kantor, 2 = siap diambil kurir"""
    if not r or not r.get('pkt') or r.get('beres') or r.get('smp') or r.get('srh') or not (r.get('ant') or r.get('tiba') and wilayah(r) in KECAMATAN):
        return 0
    return 2 if r.get('tiba') else 1


def paket_tunggu():
    R = [(j, id, r) for j, i in db.execute("SELECT jalur, isi FROM dok WHERE jalur LIKE 'catatan/%'").fetchall() for id, r in (json.loads(i).get('rows') or {}).items() if r and r.get('pkt') and not (r.get('beres') or r.get('smp') or r.get('srh') or r.get('amb'))]
    # ongkos antar dicatat di satu paket saja; paket lain milik nomor yang sama yang sudah tiba ikut diantar sekalian
    ikut = {r['hp'] for _, _, r in R if minta_antar(r) == 2 and r.get('hp') and wilayah(r) not in KECAMATAN}
    return [(j, id, r) for j, id, r in R if minta_antar(r) or r.get('tiba') and r.get('hp') in ikut and wilayah(r) == 'grogot']


def daftar_kurir():
    with KUNCI:
        return {'kurir': [n for (n,) in db.execute("SELECT nama FROM tamu WHERE peran='kurir' ORDER BY nama")]}


def angka_baris(r, *K):
    return [r.get(k) if type(r.get(k)) in (int, float) else 0 for k in K]


def paket_kurir(nama):
    """(jalur, id, baris) semua paket yang diserahkan ke kurir ini"""
    for j, i in db.execute("SELECT jalur, isi FROM dok WHERE jalur LIKE 'catatan/%' AND instr(isi, ?)", ('"kra":"%s"' % nama,)).fetchall():
        for id, r in (json.loads(i).get('rows') or {}).items():
            if r and r.get('pkt') and r.get('kra') == nama and r.get('srh'):
                yield j, id, r


def foto_kurir(nama, kode):
    """kurir hanya membuka foto paket yang dia bawa, pernah dia antar, atau yang menunggu diambil"""
    if not KODE_FOTO.fullmatch(kode):
        return False
    with KUNCI:
        return any(kode in (r.get('fa'), r.get('fb'), r.get('ft')) or kode in str(r.get('fbx') or '').split() for L in (paket_kurir(nama), paket_tunggu()) for _, _, r in L)


def baca_kurir(nama, sejak, lahir):
    with KUNCI:
        v = versi(); o = {'lahir': LAHIR, 'v': v, 'nama': nama}
        if lahir == LAHIR and sejak == v:
            return o
        L, P, M = list(paket_kurir(nama)), aturan()[1], paket_tunggu()
    hari = datetime.now(WITA).replace(hour=0, minute=0, second=0, microsecond=0).timestamp() * 1000
    foto = lambda r: next((r[k] for k in ('ft', 'fb') if isinstance(r.get(k), str) and KODE_FOTO.fullmatch(r[k])), '')
    fotos = lambda r: [] if foto(r) != r.get('fb') else [k for k in str(r.get('fbx') or '').split() if KODE_FOTO.fullmatch(k)]
    teks, A, B = lambda x: x if isinstance(x, str) else '', [], []
    for _, id, r in L:
        amt, total, srh, smp, tn, tns, ggt, kg = angka_baris(r, 'amt', 'total', 'srh', 'smp', 'tn', 'tns', 'ggt', 'kg')
        q = {'id': id, 'nama': teks(r.get('name')), 'resi': teks(r.get('ref'))}
        if smp:
            if smp >= hari or (tn and not tns):  # yang sudah selesai tidak membawa nomor dan alamat lagi
                B.append(dict(q, smp=smp, bcr=teks(r.get('bcr')), tn=tn, tns=tns, bukti=teks(r.get('fa'))))
        elif not r.get('beres'):
            A.append(dict(q, foto=foto(r), fotos=fotos(r), hp=teks(r.get('hp')), alm=teks(r.get('alm')), wil=wilayah(r), kg=kg, sisa=max(0, total - amt), srh=srh, gga=teks(r.get('gga')) if ggt > srh else ''))
    # nomornya baru terbuka setelah diambil; grup hanya penanda paket milik orang yang sama
    T = [{'id': id, 'nama': teks(r.get('name')), 'resi': teks(r.get('ref')), 'alm': teks(r.get('alm')), 'wil': wilayah(r), 'kg': angka_baris(r, 'kg')[0], 'sisa': max(0, angka_baris(r, 'total')[0] - angka_baris(r, 'amt')[0]), 'siap': 1 if r.get('tiba') else 0, 'foto': foto(r), 'fotos': fotos(r), 'grup': hmac.new(SAMAR, str(r.get('hp') or r.get('gab') or id).encode(), 'sha256').hexdigest()[:12]} for _, id, r in M]
    q = P.get('qris')
    return dict(o, tunggu=T, antar=sorted(A, key=lambda x: x['srh']), selesai=sorted(B, key=lambda x: -x['smp']), qris=q if q is False else {k: q[k] for k in ('nama', 'sisi', 'bit') if k in q} if isinstance(q, dict) else None)


def riwayat_kurir(nama, bln):
    """paket yang sudah diantar akun ini selama satu bulan, dan hitungan kerjanya. Tanpa nomor dan alamat customer"""
    if not re.fullmatch(r'20\d\d-(0[1-9]|1[0-2])', bln):
        raise Salah('invalid_argument')
    tgl = lambda t: datetime.fromtimestamp(t / 1000, WITA).strftime('%Y-%m-%d')
    teks, L, awal = lambda x: x if isinstance(x, str) else '', [], bln
    with KUNCI:
        P = list(paket_kurir(nama))
    tujuan, sehari, langsung = set(), 0, 0
    for _, id, r in P:
        srh, smp, tn, tns, ggt, kg = angka_baris(r, 'srh', 'smp', 'tn', 'tns', 'ggt', 'kg')
        if not smp:
            continue
        d = tgl(smp); awal = min(awal, d[:7])
        if d[:7] != bln:
            continue
        fa = teks(r.get('fa')); tujuan.add((d, r.get('hp') or id)); sehari += tgl(srh) == d; langsung += not srh < ggt < smp
        L.append({'id': id, 'd': d, 'nama': teks(r.get('name')), 'resi': teks(r.get('ref')), 'wil': wilayah(r), 'kg': kg, 'srh': srh, 'smp': smp, 'bcr': teks(r.get('bcr')), 'tn': tn, 'tns': tns, 'ulang': 1 if srh < ggt < smp else 0, 'bukti': fa if KODE_FOTO.fullmatch(fa) and os.path.exists(os.path.join(FOTO, fa)) else ''})
    return {'bln': bln, 'awal': awal, 'paket': len(L), 'tujuan': len(tujuan), 'hari': len({x['d'] for x in L}), 'sehari': sehari, 'langsung': langsung, 'tunai': sum(x['tn'] for x in L), 'pegang': sum(x['tn'] for x in L if not x['tns']), 'daftar': sorted(L, key=lambda x: -x['smp'])}


def tulis_kurir(nama, m):
    I, aksi, cara = m.get('ids'), m.get('aksi'), m.get('bayar', '')
    if not isinstance(I, list) or not 1 <= len(I) <= 40 or not all(isinstance(i, str) for i in I) or aksi not in ('sampai', 'gagal', 'batal', 'ambil', 'lepas') or cara not in ('', 'tunai', 'tf', 'belum'):
        raise Salah('invalid_argument')
    kini, hari, W = int(time.time() * 1000), datetime.now(WITA).strftime('%Y-%m-%d'), {}
    with KUNCI:
        R = [(j, id, r) for j, id, r in paket_kurir(nama) if id in I]
        if aksi == 'ambil' and not R:  # kiriman ulang dibiarkan lewat karena paketnya sudah miliknya
            R = [(j, id, r) for j, id, r in paket_tunggu() if id in I and r.get('tiba')]
        if len(R) != len(set(I)):  # sudah ditarik kembali atau dipindah ke kurir lain
            raise Salah('berubah')
        if aksi in ('ambil', 'lepas'):
            if any(r.get('smp') or r.get('beres') for _, _, r in R):
                raise Salah('berubah')
            U = [(j, id, {'kra': nama, 'srh': kini} if aksi == 'ambil' else {'kra': '', 'srh': 0}) for j, id, r in R if aksi == 'lepas' or not r.get('srh')]
        elif aksi == 'gagal':
            ket = ' '.join(str(m.get('ket') or '').split())
            if not 1 <= len(ket) <= 80:
                raise Salah('invalid_argument')
            if any(r.get('smp') or r.get('beres') for _, _, r in R):
                raise Salah('berubah')
            U = [(j, id, {'ggt': kini, 'gga': ket}) for j, id, r in R]
        elif aksi == 'sampai':
            if all(r.get('smp') for _, _, r in R):  # kiriman ulang saat sinyal jelek
                return {'ok': 1}
            # wajib ada foto bukti yang baru dikirim dan belum dipakai di paket mana pun
            bukti = m.get('foto')
            if not isinstance(bukti, str) or buka_foto(bukti, False) is None or db.execute("SELECT 1 FROM dok WHERE jalur LIKE 'catatan/%' AND instr(isi, ?) LIMIT 1", ('"%s"' % bukti,)).fetchone():
                raise Salah('tanpa_foto')
            U, jumlah = [], 0
            for j, id, r in R:
                amt, total, cod, ant = angka_baris(r, 'amt', 'total', 'cod', 'ant'); sisa = max(0, total - amt); jumlah += sisa
                if r.get('smp') or r.get('beres'):
                    raise Salah('berubah')
                u = {'smp': kini, 'bks': 0, 'fa': bukti, 'bcr': cara if sisa else '', 'tn': 0, 'tns': 0}
                if sisa and cara == 'tunai':  # sama dengan bayar() di halaman Finance untuk paket yang sudah tiba
                    L = (r['by'] if isinstance(r.get('by'), list) and r['by'] else [[min(str(r.get('d')), datetime.fromtimestamp((r.get('at') or kini) / 1000, WITA).strftime('%Y-%m-%d')), amt]]) if amt else []
                    u.update(tn=sisa, amt=total, by=L + [[hari, sisa]], fee=min(cod, total))
                    if cod and not amt:
                        u['kur'] = 'kantor'
                if not sisa or cara == 'tunai':
                    u['beres'] = kini
                U.append((j, id, u))
            # tagihannya berubah sejak dilihat kurir, misalnya customer baru saja transfer
            if jumlah != m.get('sisa') or (jumlah and not cara):
                raise Salah('berubah')
        else:
            U = []
            for j, id, r in R:
                amt, total, cod, tn, smp = angka_baris(r, 'amt', 'total', 'cod', 'tn', 'smp')
                if not smp:
                    continue
                if kini - smp > BATAL_MENIT * 60000 or r.get('tns') or (tn and amt != total):
                    raise Salah('berubah')
                u = {'smp': 0, 'bks': 0, 'fa': '', 'bcr': '', 'tn': 0, 'beres': 0}
                if tn:
                    u.update(amt=amt - tn, by=(r.get('by') or [])[:-1], fee=min(cod, amt - tn))
                    if cod and amt == tn:
                        u['kur'] = ''
                U.append((j, id, u))
        for j, id, u in U:
            W.setdefault(j, {})[id] = u
        for j, rows in W.items():
            tulis('kurir-' + nama, {'jalur': j, 'jenis': 'update', 'isi': {'rows': rows}})
    if aksi in ('gagal', 'sampai'):
        kabarkan('gagal' if aksi == 'gagal' else 'bukti')
    return {'ok': 1}


def bagi(bk, P):
    return {'sk': P[bk + '_kas'], 'sm': P[bk + '_mitra']} if bk in ('hitam', 'silver') else {'sk': 0, 'sm': 0}


def baca_admin(nama, sejak, lahir):
    o = baca(sejak, lahir)
    o['dok'] = [dict(d, isi=isi_admin(d['jalur'], d['isi'], nama)) for d in o['dok']]
    return o


def kpi(hari, hanya=None):
    """hasil kerja admin satu hari, tujuh hari terakhir untuk grafik, dan yang masih menunggu sekarang"""
    try:
        h = date.fromisoformat(hari)
    except ValueError:
        raise Salah('invalid_argument')
    awal = (h - timedelta(days=6)).isoformat()
    with KUNCI:
        P = aturan()[1]
        R = {id: r for (i,) in db.execute("SELECT isi FROM dok WHERE jalur LIKE 'catatan/%'") for id, r in (json.loads(i).get('rows') or {}).items() if r}
        L = db.execute('SELECT waktu, siapa, jenis, id, nilai FROM kerja WHERE waktu>=? AND waktu<? ORDER BY n', (awal, (h + timedelta(days=1)).isoformat())).fetchall()
        A = {n for (n,) in db.execute("SELECT nama FROM tamu WHERE peran='admin'")}
    A |= {q[1] for q in L if q[0][:10] == hari}
    target = {k: P.get('kpi_' + k) if type(P.get('kpi_' + k)) in (int, float) and P.get('kpi_' + k) > 0 else 0 for k in ('order', 'paket', 'menit')}

    def satu(n):
        K = [q for q in L if q[1] == n]; H = [q for q in K if q[0][:10] == hari]
        # yang sudah dihapus lagi, atau tandanya diurungkan, tidak dihitung
        ada = lambda Q, *J: {(q[2], q[3]) for q in Q if q[2] in J and q[3] in R and (q[2] not in ('tagih', 'tiba', 'beres') or R[q[3]].get(q[2]))}
        uang = lambda j: [q[4] for q in H if q[2] == j and q[3] in R]
        T = list({q[3]: q[4] for q in H if q[2] == 'terima' and q[3] in R}.values())
        o = {'nama': n, 'order': len(ada(H, 'order')) + len(T), 'terima': len(T), 'menit': round(sum(T) / len(T)) if T else None, 'paket': len(ada(H, 'paket')), 'catat': len(ada(H, 'catat')),
             'tagih': len(ada(H, 'tagih')), 'tiba': len(ada(H, 'tiba')), 'beres': len(ada(H, 'beres')), 'bayar': len(uang('bayar')), 'uang': sum(uang('bayar')), 'koreksi': len(uang('koreksi')), 'kurang': sum(uang('koreksi')),
             'ubah': len(ada(H, 'ubah')), 'minta': len({q[3] for q in H if q[2] == 'minta'}), 'hapus': len({q[3] for q in H if q[2] == 'hapus' and q[3] not in R}), 'tolak': len({q[3] for q in H if q[2] == 'tolak' and q[3] not in R}), 'mulai': H[0][0][11:16] if H else '', 'akhir': H[-1][0][11:16] if H else ''}
        N = [min(1, o[k] / target[k]) for k in ('order', 'paket') if target[k]] + ([min(1, target['menit'] / max(1, o['menit']))] if target['menit'] and T else [])
        o['nilai'] = round(sum(N) / len(N) * 100) if N else None
        o['minggu'] = [[x, len(ada([q for q in K if q[0][:10] == x], 'order', 'terima', 'paket', 'catat'))] for x in ((h - timedelta(days=6 - i)).isoformat() for i in range(7))]
        return o
    pkt = [r for r in R.values() if r.get('pkt') and not r.get('beres')]
    return {'hari': hari, 'target': target, 'admin': [satu(n) for n in sorted(A) if hanya is None or n == hanya],
            'tunggu': {'web': sum(1 for r in R.values() if r.get('kas') == 'web'), 'tagih': sum(1 for r in pkt if not r.get('tagih') and not r.get('tiba') and (r.get('amt') or 0) < (r.get('total') or 0)), 'ambil': sum(1 for r in pkt if r.get('tiba'))}}


# ---- akun pelanggan dan koin. Pintunya /akun/: masuk dengan nomor WhatsApp dan PIN. Satu akun untuk travel, jastip, dan paket.
# Pendaftaran baru berlaku setelah admin mencocokkan nomor pengirim kodenya di WhatsApp, karena yang masuk bisa melihat semua riwayat nomor itu.
# 1 koin = Rp1. Semua perubahan saldo hanya lewat tabel koin; saldo selalu jumlah barisnya. Di baris order dan paket: kn = bagian amt yang dibayar dengan koin.
# kn milik server: kiriman Finance yang belum melihat pembayaran koin terbaru tidak bisa menimpa uangnya, dan baris yang dihapus mengembalikan koinnya.
KOIN_MIN, KOIN_MAKS, SESI_PELANGGAN, PENDAFTAR_JAM = 20_000, 2_000_000, 60, 48
KUNCI_PIN = {}  # nomor -> [salah beruntun, terkunci sampai]; nomor yang tidak terdaftar ikut dihitung supaya jawabannya sama
simpanan_hp = (-1, {})
bulat = lambda x: int(x) if type(x) in (int, float) and math.isfinite(x) else 0


def nomor(x):
    n = re.sub(r'\D', '', x) if isinstance(x, str) and len(x) <= 24 else ''
    return '0' + n[2:] if n.startswith('62') else '0' + n if n.startswith('8') else n


def nomor_wajib(x):
    n = nomor(x)
    if not re.fullmatch(r'08\d{7,12}', n):
        raise Salah('invalid_argument')
    return n


def saldo_koin(hp):
    return db.execute('SELECT COALESCE(SUM(jumlah), 0) FROM koin WHERE hp=?', (hp,)).fetchone()[0]


def tambah_koin(hp, jumlah, jenis, ref, ket, siapa):
    db.execute('INSERT INTO koin(waktu, hp, jumlah, jenis, ref, ket, siapa) VALUES(?,?,?,?,?,?,?)', (sekarang(), hp, jumlah, jenis, ref, ket[:120], siapa))


def jaga_koin(lama, isi):
    """sebelum digabung: baris utuh dari Finance yang belum memuat pembayaran koin terakhir tidak ikut mengubah uangnya"""
    if not isinstance(isi.get('rows'), dict):
        return isi
    L, R = lama.get('rows') or {}, {}
    for id, r in isi['rows'].items():
        a = L.get(id)
        if isinstance(r, dict) and 'd' in r and a and bulat(r.get('kn')) != bulat(a.get('kn')):
            r = {k: x for k, x in r.items() if k not in ('kn', 'amt', 'by', 'fee', 'beres')}
        R[id] = r
    return dict(isi, rows=R)


def selaras_koin(siapa, lama, baru, kena, hp=None):
    """di dalam transaksi tulis(): jumlah koin yang dipegang sebuah baris selalu sama dengan kn-nya. True kalau saldo ada yang berubah"""
    L, B, ubah = lama.get('rows') or {}, baru.get('rows') or {}, False
    for id in kena:
        a, r = L.get(id) or {}, B.get(id)
        if not a.get('kn') and not (r or {}).get('kn'):
            continue
        q = db.execute("SELECT hp, -SUM(jumlah) FROM koin WHERE ref=? AND jenis IN ('pakai','kembali') GROUP BY hp ORDER BY MAX(n) DESC LIMIT 1", (id,)).fetchone()
        pegang, punya = (q[1], q[0]) if q else (0, None)
        mau = max(0, min(bulat(r.get('kn')), bulat(r.get('amt')))) if r else 0
        ket = str((r or a).get('ref') or (r or a).get('name') or '')
        if mau > pegang:
            tuan, kurang = hp or punya, mau - pegang
            dapat = max(0, min(kurang, saldo_koin(tuan))) if tuan and (hp or not a) else 0
            if hp and dapat < kurang:
                raise Salah('saldo_kurang')
            if dapat:
                tambah_koin(tuan, -dapat, 'pakai', id, ket, siapa); ubah = True
            if dapat < kurang:  # kn karangan, atau koinnya sudah terpakai sebelum baris yang dihapus dipulihkan
                potong = kurang - dapat; r['amt'] = bulat(r.get('amt')) - potong; mau -= potong
                for p in reversed(r['by'] if isinstance(r.get('by'), list) else []):
                    n = min(potong, p[1]); p[1] -= n; potong -= n
                r['by'] = [p for p in r.get('by') or [] if p[1]]
        elif mau < pegang:
            tambah_koin(punya, pegang - mau, 'kembali', id, ket, siapa); ubah = True
        if r is not None:
            r['kn'] = mau
    return ubah


def catat_koin():
    """ringkasan koin per hari untuk laporan keuangan: satu baris kas 'koin' per tanggal. tp = top up, bn = bonus dan koreksi, pk = dipakai"""
    with KUNCI:
        H = {}
        for t, tp, bn, pk in db.execute("SELECT substr(waktu, 1, 10), SUM(CASE WHEN jenis='topup' THEN jumlah ELSE 0 END), SUM(CASE WHEN jenis IN ('bonus','koreksi') THEN jumlah ELSE 0 END), -SUM(CASE WHEN jenis IN ('pakai','kembali') THEN jumlah ELSE 0 END) FROM koin GROUP BY 1"):
            H['koin-' + t] = {'id': 'koin-' + t, 't': 'info', 'kas': 'koin', 'd': t, 'name': 'Koin pelanggan', 'cat': '', 'ref': '', 'note': '', 'amt': 0, 'tax': 0, 'fee': 0, 'total': 0, 'tp': tp, 'bn': bn, 'pk': pk, 'at': 0}
        a = db.execute("SELECT isi FROM dok WHERE jalur='catatan/koin'").fetchone(); A = json.loads(a[0]).get('rows', {}) if a else {}
        beda = {id: r for id, r in H.items() if A.get(id) != r}
        if beda:
            tulis('koin', {'jalur': 'catatan/koin', 'jenis': 'set', 'isi': {'rows': beda}})


def baris_hp():
    """{nomor: [(jalur, id, baris)]} dari semua catatan; dibaca ulang hanya kalau catatannya berubah"""
    global simpanan_hp
    with KUNCI:
        v = versi()
        if simpanan_hp[0] != v:
            H = {}
            for j, i in db.execute("SELECT jalur, isi FROM dok WHERE jalur LIKE 'catatan/%'").fetchall():
                for id, r in (json.loads(i).get('rows') or {}).items():
                    n = nomor(r.get('hp')) if r else ''
                    if n:
                        H.setdefault(n, []).append((j, id, r))
            simpanan_hp = v, H
        return simpanan_hp[1]


transaksi = lambda r: r.get('t') == 'in' and bool(r.get('pkt') or r.get('ord')) and not r.get('mod')


def persen_koin(P):
    n = P.get('koin_persen', 1)
    return min(20, max(0, n)) if type(n) in (int, float) and math.isfinite(n) else 0


def selesai(r, hari):
    return bool(r.get('smp') or r.get('amb') or r.get('beres')) if r.get('pkt') else str(r.get('d')) < hari


def nilai_layanan(r):
    """yang dihitung untuk bonus: ongkir dan antar, bukan harga barang COD"""
    return max(0, bulat(min(r.get('amt') or 0, r.get('total') or 0)) - -(-bulat(r.get('cod')) // 1000) * 1000)


def beri_bonus():
    """bonus sekali per transaksi lunas yang sudah selesai, sejak hari akunnya dibuat"""
    with KUNCI:
        persen, hari, ubah = persen_koin(aturan()[1]), datetime.now(WITA).strftime('%Y-%m-%d'), False
        if not persen:
            return
        H, sudah = baris_hp(), {x for (x,) in db.execute("SELECT ref FROM koin WHERE jenis='bonus'")}
        for hp, dibuat in db.execute('SELECT hp, dibuat FROM pelanggan').fetchall():
            for _, id, r in H.get(hp, []):
                if id in sudah or not transaksi(r) or r.get('kas') or str(r.get('d')) < dibuat[:10] or not (r.get('total') or 0) > 0 or (r.get('amt') or 0) < r['total'] or not selesai(r, hari):
                    continue
                n = math.floor(nilai_layanan(r) * persen / 100)
                if n > 0:
                    tambah_koin(hp, n, 'bonus', id, str(r.get('ref') or ''), 'sistem'); ubah = True
    if ubah:
        catat_koin()


def putar_bonus():
    while True:
        try:
            beri_bonus()
        except Exception as e:
            print('bonus koin gagal:', type(e).__name__, e, file=sys.stderr, flush=True)
        time.sleep(600)


def periksa_pin(x):
    if not isinstance(x, str) or not re.fullmatch(r'\d{6}', x):
        raise Salah('invalid_argument')
    if len({(int(b) - int(a)) % 10 for a, b in zip(x, x[1:])}) == 1:  # 111111, 123456, 987654
        raise Salah('pin_mudah')
    return x


def daftar_pelanggan(m):
    nama, hp, pin = m.get('nama'), nomor_wajib(m.get('hp')), periksa_pin(m.get('pin'))
    nama = ' '.join(''.join(c if c.isprintable() else ' ' for c in nama).split()) if isinstance(nama, str) else ''
    if not 2 <= len(nama) <= 60:
        raise Salah('invalid_argument')
    garam, id, kode = os.urandom(16), secrets.token_urlsafe(16), 'PE-' + ''.join(secrets.choice('23456789') for _ in range(5)); kunci = peras(pin, garam)
    with KUNCI:
        kini = int(time.time()); db.execute('DELETE FROM pendaftar WHERE waktu<?', (kini - PENDAFTAR_JAM * 3600,))
        if db.execute("SELECT COUNT(*) FROM pendaftar WHERE status=''").fetchone()[0] >= 200 or db.execute('SELECT COUNT(*) FROM pendaftar WHERE hp=? AND waktu>?', (hp, kini - 86400)).fetchone()[0] >= 5:
            raise Salah('quota_exceeded')
        db.execute('INSERT INTO pendaftar VALUES(?,?,?,?,?,?,?,?)', (sidik(id), hp, nama, garam, kunci, kode, kini, ''))
    kabarkan('daftar')
    return {'id': id, 'kode': kode}


def status_pendaftar(m):
    id = m.get('id')
    with KUNCI:
        a = db.execute('SELECT status, waktu FROM pendaftar WHERE id=?', (sidik(id) if isinstance(id, str) and len(id) < 60 else '',)).fetchone()
    return {'status': 'habis' if not a or a[1] < time.time() - PENDAFTAR_JAM * 3600 else a[0] or 'tunggu'}


def masuk_pelanggan(m):
    hp, pin = nomor_wajib(m.get('hp')), m.get('pin')
    if not isinstance(pin, str) or not re.fullmatch(r'\d{6}', pin):
        raise Salah('not_granted')

    def terkunci():
        q = KUNCI_PIN.get(hp)
        if q and q[1] > time.time():
            e = Salah('terkunci'); e.menit = math.ceil((q[1] - time.time()) / 60); raise e
    with KUNCI:
        terkunci(); a = db.execute('SELECT garam, kunci FROM pelanggan WHERE hp=?', (hp,)).fetchone()
        # dihitung salah dulu sebelum diperiksa, jadi percobaan bersamaan tidak melewati batas
        if len(KUNCI_PIN) > 20000:
            for k in [k for k, q in KUNCI_PIN.items() if q[1] < time.time()]:
                del KUNCI_PIN[k]
        q = KUNCI_PIN.setdefault(hp, [0, 0]); q[0] += 1
        if q[0] % 5 == 0:
            q[1] = time.time() + {5: 900, 10: 3600}.get(q[0], 86400)
    cocok = hmac.compare_digest(peras(pin, a[0] if a else b'0' * 16), a[1] if a else b'0' * 32)
    with KUNCI:
        if not a or not cocok or not db.execute('SELECT 1 FROM pelanggan WHERE hp=? AND kunci=?', (hp, a[1])).fetchone():
            terkunci(); raise Salah('not_granted')
        KUNCI_PIN.pop(hp, None); t = secrets.token_urlsafe(32); kini = int(time.time())
        db.execute('DELETE FROM sesip WHERE sampai<?', (kini,)); db.execute('INSERT INTO sesip VALUES(?,?,?)', (sidik(t), hp, kini + SESI_PELANGGAN * 86400))
        db.execute('DELETE FROM sesip WHERE hp=? AND k NOT IN (SELECT k FROM sesip WHERE hp=? ORDER BY sampai DESC, rowid DESC LIMIT 5)', (hp, hp))
        db.execute('UPDATE pelanggan SET masuk=? WHERE hp=?', (sekarang(), hp))
    return t


samar = lambda id: hmac.new(SAMAR, ('pelanggan|' + str(id)).encode(), 'sha256').hexdigest()[:16]


def masih_kira(r, P):
    """ongkir paket di atas 1 kg yang belum ditimbang ulang; sama dengan perkiraan() di halaman Finance"""
    return bool(r.get('pkt')) and (r.get('kg') or 0) > 1 and not r.get('tbg') and not r.get('beres') and (r['kir'] == 2 if r.get('kir') else P.get('kira', 1) != 0)


def bisa_koin(r, P):
    """COD dibayar ke kurir ekspedisi dan uang yang dipegang mitra tidak lewat kas Paser Express, jadi tidak bisa dengan koin"""
    return transaksi(r) and not r.get('kas') and not r.get('cod') and not r.get('mt') and not masih_kira(r, P) and bulat(r.get('total')) > bulat(r.get('amt'))


TEMPAT = [('balikpapan', r'\b(balikpapan|bpn|bpp)\b'), ('samarinda', r'\b(samarinda|smd)\b'), ('banjarmasin', r'\b(banjarmasin|bjm)\b'), ('penajam', r'\b(penajam|pnj|ppu)\b'), ('batukajang', r'\b(batu ?kajang|bk)\b'), ('grogot', r'\b(tanah grogot|t(?:n|an)?a?h?\.? ?grogot|grogot|tgt)\b')]


def promo_tiket(R):
    """tiket Januari yang terkumpul di rute dan jam yang sama; hitungannya sama dengan tiketPromo() di halaman Finance"""
    kota, K, klaim, perlu = lambda x: next((k for k, p in TEMPAT if re.search(p, x, re.I)), x.strip().lower()), {}, {}, 5
    for _, _, r in R:
        if r.get('kas') == 'kontak' and isinstance(r.get('klaim'), dict):
            klaim = r['klaim']
        if r.get('kas') or r.get('t') != 'in' or r.get('pkt') or not '2027-01-01' <= str(r.get('d')) <= '2027-01-31' or not r.get('total'):
            continue
        asal, tuj, jam = (str(r.get(k) or '') for k in ('asal', 'tuj', 'jam'))
        if not asal or not tuj or not jam:
            continue
        jam = re.sub(r'^(\d)\.', r'0\1.', jam); k = '%s-%s-%s' % (kota(asal), kota(tuj), re.sub(r'\D', '', jam)); q = K.setdefault(k, {'rute': '%s ke %s, jam %s' % (asal, tuj, jam), 'tgl': [], 'belum': 0}); org = max(1, bulat(r.get('org')))
        if (r.get('amt') or 0) < r['total']:
            q['belum'] += org
        else:
            q['tgl'] += [r['d']] * org
    H = []
    for k, q in K.items():
        pakai, T, batas = bulat(klaim.get(k)), sorted(q['tgl']), ''
        if len(T) // perlu > pakai:
            d = date.fromisoformat(T[(pakai + 1) * perlu - 1]); y, b = (d.year + 1, 1) if d.month == 12 else (d.year, d.month + 1)
            batas = date(y, b, min(d.day, ((date(y + b // 12, b % 12 + 1, 1)) - timedelta(days=1)).day)).isoformat()
        H.append({'rute': q['rute'], 'n': len(T) - pakai * perlu, 'perlu': perlu, 'belum': q['belum'], 'batas': batas})
    return sorted(H, key=lambda q: -q['n'])


def baca_pelanggan(hp):
    with KUNCI:
        beri_bonus(); P, R = aturan()[1], baris_hp().get(hp, [])
        nama = db.execute('SELECT nama FROM pelanggan WHERE hp=?', (hp,)).fetchone()[0]; saldo = saldo_koin(hp)
        N = [{'w': w, 'n': n, 'jenis': j, 'ket': k} for w, n, j, k in db.execute('SELECT waktu, jumlah, jenis, ket FROM koin WHERE hp=? ORDER BY n DESC LIMIT 60', (hp,))]
        U = [{'id': i[:8], 'n': n, 'w': w, 'status': s, 'ket': k} for i, n, w, s, k in db.execute("SELECT id, jumlah, waktu, status, ket FROM topup WHERE hp=? AND (status='' OR waktu>?) ORDER BY waktu DESC LIMIT 8", (hp, int(time.time()) - 7 * 86400))]
    teks, lama, hari, A, B = lambda x: x if isinstance(x, str) else '', (datetime.now(WITA).date() - timedelta(days=120)).isoformat(), datetime.now(WITA).strftime('%Y-%m-%d'), [], []
    for _, id, r in R:
        if not transaksi(r) or r.get('kas') not in (None, '', 'web') or teks(r.get('d')) < lama:
            continue
        amt, total = bulat(r.get('amt')), bulat(r.get('total')); web = r.get('kas') == 'web'
        q = {'id': samar(id), 'd': r['d'], 'ref': teks(r.get('ref')), 'nama': teks(r.get('name')), 'total': total, 'sisa': max(0, total - amt), 'kn': bulat(r.get('kn')), 'bisa': 1 if bisa_koin(r, P) else 0, 'foto': [k for k in [teks(r.get('fb'))] + teks(r.get('fbx')).split() + [teks(r.get(k)) for k in ('ft', 'fk', 'fa')] if KODE_FOTO.fullmatch(k)]}
        if r.get('pkt'):
            tahap = 'sampai' if r.get('smp') else 'diambil' if r.get('amb') else 'selesai' if r.get('beres') else 'diantar' if r.get('srh') else 'tiba' if r.get('tiba') else 'jalan'
            A.append(dict(q, tahap=tahap, w=bulat(r.get({'sampai': 'smp', 'diambil': 'amb', 'selesai': 'beres', 'diantar': 'srh', 'tiba': 'tiba'}.get(tahap, '')) if tahap != 'jalan' else 0), wil=wilayah(r), kg=r.get('kg') if type(r.get('kg')) in (int, float) else 0, cod=bulat(r.get('cod')), kira=1 if masih_kira(r, P) else 0))
        else:
            B.append(dict(q, web=1 if web else 0, lewat=1 if r['d'] < hari else 0, jst=1 if r.get('jst') else 0, sew=teks(r.get('sew')), org=max(1, bulat(r.get('org'))), **{k: teks(r.get(k)) for k in ('asal', 'tuj', 'jam', 'krs', 'jpt', 'trn', 'brg', 'pnm')}))
    q = P.get('qris')
    return {'nama': nama, 'hp': hp, 'saldo': saldo, 'riwayat': N, 'topup': U, 'paket': sorted(A, key=lambda x: x['d'], reverse=True)[:60], 'tiket': sorted(B, key=lambda x: (x['d'], x['jam']), reverse=True)[:60], 'promo': promo_tiket(R), 'info': teks(P.get('promo_teks'))[:400], 'persen': persen_koin(P), 'min': KOIN_MIN, 'maks': KOIN_MAKS, 'rek': teks(P.get('rek_pe')), 'qris': q if q is False else {k: q[k] for k in ('nama', 'sisi', 'bit') if k in q} if isinstance(q, dict) else None}


def minta_topup(hp, m):
    n, no = m.get('jumlah'), m.get('no')
    if type(n) is not int or not KOIN_MIN <= n <= KOIN_MAKS or not isinstance(no, str) or not re.fullmatch(r'[a-z0-9]{8,24}', no):
        raise Salah('invalid_argument')
    try:
        foto = base64.b64decode(m.get('foto') or '', validate=True)
    except (ValueError, TypeError):
        raise Salah('invalid_argument')
    if not 100 < len(foto) <= MAKS_FOTO:
        raise Salah('invalid_argument')
    with KUNCI:
        id, kini = samar(hp + '|' + no), int(time.time())
        if db.execute('SELECT 1 FROM topup WHERE id=?', (id,)).fetchone():  # kiriman ulang saat sinyal jelek
            return baca_pelanggan(hp)
        if db.execute("SELECT COUNT(*) FROM topup WHERE hp=? AND (status='' OR waktu>?)", (hp, kini - 86400)).fetchone()[0] >= 6 or db.execute("SELECT COUNT(*) FROM topup WHERE hp=? AND status=''", (hp,)).fetchone()[0] >= 3:
            raise Salah('quota_exceeded')
        db.execute('INSERT INTO topup VALUES(?,?,?,?,?,?,?,?)', (id, hp, n, kini, '', simpan_foto(foto)['kode'], '', ''))
    kabarkan('topup')
    return baca_pelanggan(hp)


def bayar_koin(hp, m):
    """membayar sisa sebuah tiket atau paket milik nomor ini; kalau koinnya kurang, dipakai sebagian"""
    hari = datetime.now(WITA).strftime('%Y-%m-%d')
    with KUNCI:
        q = next(((j, id, r) for j, id, r in baris_hp().get(hp, []) if samar(id) == m.get('id')), None)
        if not q or not bisa_koin(q[2], aturan()[1]):
            raise Salah('berubah')
        j, id, r = q; amt, total, kn = bulat(r.get('amt')), bulat(r.get('total')), bulat(r.get('kn')); n = min(total - amt, saldo_koin(hp))
        if n <= 0:
            raise Salah('saldo_kurang')
        if m.get('jumlah') != n:  # tagihan atau saldonya berubah sejak dilihat
            raise Salah('berubah')
        L = ([list(p) for p in r['by']] if isinstance(r.get('by'), list) and r['by'] else [[min(str(r.get('d')), datetime.fromtimestamp((r.get('at') or time.time() * 1000) / 1000, WITA).strftime('%Y-%m-%d')), amt]]) if amt else []
        if L and L[-1][0] == hari:
            L[-1][1] += n
        else:
            L.append([hari, n])
        u = {'kn': kn + n, 'amt': amt + n, 'by': L}
        if r.get('pkt') and (r.get('amb') or r.get('smp')) and amt + n >= total:
            u['beres'] = int(time.time() * 1000)
        tulis('pelanggan-' + hp, {'jalur': j, 'jenis': 'update', 'isi': {'rows': {id: u}}}, hp)
    return baca_pelanggan(hp)


def daftar_koin(pemilik):
    """untuk kantor: pendaftar dan top up yang menunggu, lalu semua akun beserta saldonya"""
    with KUNCI:
        kini = int(time.time())
        S = dict(db.execute('SELECT hp, SUM(jumlah) FROM koin GROUP BY hp').fetchall())
        L = {h: n for h, n in db.execute('SELECT hp, nama FROM pelanggan')}
        o = {'daftar': [{'id': i[:16], 'hp': h, 'nama': n, 'kode': k, 'w': w, 'lama': L.get(h, '')} for i, h, n, k, w in db.execute("SELECT id, hp, nama, kode, waktu FROM pendaftar WHERE status='' AND waktu>? ORDER BY waktu", (kini - PENDAFTAR_JAM * 3600,))],
             'topup': [{'id': i, 'hp': h, 'nama': L.get(h, ''), 'n': n, 'w': w, 'foto': f} for i, h, n, w, f in db.execute("SELECT id, hp, jumlah, waktu, foto FROM topup WHERE status='' ORDER BY waktu")],
             'akun': [{'hp': h, 'nama': n, 'saldo': S.get(h, 0), 'dibuat': d[:10], 'masuk': m[:10]} for h, n, d, m in db.execute('SELECT hp, nama, dibuat, masuk FROM pelanggan ORDER BY masuk DESC, dibuat DESC')]}
        if pemilik:
            o['gerak'] = [{'w': w, 'hp': h, 'nama': L.get(h, ''), 'n': n, 'jenis': j, 'ket': k, 'siapa': s} for w, h, n, j, k, s in db.execute('SELECT waktu, hp, jumlah, jenis, ket, siapa FROM koin ORDER BY n DESC LIMIT 60')]
    return o


def atur_koin(siapa, m, pemilik):
    aksi, id, ket = m.get('aksi'), m.get('id'), ' '.join(str(m.get('ket') or '').split())
    if aksi not in ('setuju', 'tolak', 'terima', 'kembalikan') + (('koreksi', 'hapus') if pemilik else ()) or not isinstance(id, str) or len(ket) > 80:
        raise Salah('invalid_argument')
    with KUNCI:
        if aksi in ('setuju', 'tolak'):
            a = db.execute("SELECT id, hp, nama, garam, kunci FROM pendaftar WHERE substr(id, 1, 16)=? AND status='' AND waktu>?", (id, int(time.time()) - PENDAFTAR_JAM * 3600)).fetchone()
            if not a:
                raise Salah('berubah')
            db.execute('BEGIN IMMEDIATE')
            try:
                db.execute('UPDATE pendaftar SET status=?, kunci=?, garam=? WHERE id=?', (aksi, b'', b'', a[0]))
                if aksi == 'setuju':  # nomor yang sudah punya akun: PIN diganti, saldo tetap, HP lama dikeluarkan
                    db.execute('INSERT INTO pelanggan VALUES(?,?,?,?,?,?,?) ON CONFLICT(hp) DO UPDATE SET nama=excluded.nama, garam=excluded.garam, kunci=excluded.kunci', (a[1], a[2], a[3], a[4], sekarang(), '', siapa))
                    db.execute('DELETE FROM sesip WHERE hp=?', (a[1],)); db.execute("UPDATE pendaftar SET status='tolak' WHERE hp=? AND status=''", (a[1],)); KUNCI_PIN.pop(a[1], None)
                db.execute('COMMIT')
            except BaseException:
                db.execute('ROLLBACK'); raise
        elif aksi in ('terima', 'kembalikan'):
            a = db.execute("SELECT hp, jumlah FROM topup WHERE id=? AND status=''", (id,)).fetchone()
            if not a:  # sudah diputuskan di HP lain
                raise Salah('berubah')
            if aksi == 'kembalikan' and not ket:
                raise Salah('invalid_argument')
            db.execute('BEGIN IMMEDIATE')
            try:
                db.execute('UPDATE topup SET status=?, siapa=?, ket=? WHERE id=?', ('masuk' if aksi == 'terima' else 'tolak', siapa, ket, id))
                if aksi == 'terima':
                    tambah_koin(a[0], a[1], 'topup', id, '', siapa)
                db.execute('COMMIT')
            except BaseException:
                db.execute('ROLLBACK'); raise
        else:
            if not db.execute('SELECT 1 FROM pelanggan WHERE hp=?', (id,)).fetchone():
                raise Salah('berubah')
            if aksi == 'koreksi':
                n = m.get('jumlah')
                if type(n) is not int or not n or abs(n) > KOIN_MAKS or not ket:
                    raise Salah('invalid_argument')
                if saldo_koin(id) + n < 0:
                    raise Salah('saldo_kurang')
                tambah_koin(id, n, 'koreksi', secrets.token_hex(6), ket, siapa)
            else:
                if saldo_koin(id):
                    raise Salah('ada_saldo')
                db.execute('DELETE FROM sesip WHERE hp=?', (id,)); db.execute('DELETE FROM pelanggan WHERE hp=?', (id,))
    if aksi in ('terima', 'koreksi'):
        catat_koin()
    return daftar_koin(pemilik)


JENIS = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/manifest+json', '.gz': 'application/gzip', '.wasm': 'application/wasm'}
UMUM = re.compile(r'(masuk\.js|(?:huruf|ikon)/[\w-]+\.(?:woff2|png))')
KHUSUS = re.compile(r'(app\.js|aset/[\w-]+\.webp)')
KHUSUS_KURIR = re.compile(r'(app\.js|sw\.js)')
KHUSUS_LEPAS = KHUSUS_KURIR
UMUM_AKUN = re.compile(r'(app\.js|manifest\.json)')
KHUSUS_ADMIN = re.compile(r'(app\.js|sw\.js|baca\.js|pesankan\.html|aset/[\w-]+\.webp|baca/[\w.-]+)')


class Layan(BaseHTTPRequestHandler):
    server_version, sys_version, protocol_version, timeout = 'finance', '', 'HTTP/1.0', 30

    def address_string(self):
        return 'nginx'

    def log_message(self, *a):
        pass

    def kirim(self, kode, isi, jenis='application/json; charset=utf-8', **kepala):
        b = isi if isinstance(isi, bytes) else json.dumps(isi, ensure_ascii=False, separators=(',', ':')).encode()
        self.send_response(kode); self.send_header('Content-Type', jenis); self.send_header('Content-Length', str(len(b))); self.send_header('X-Versi', VERSI); kepala.setdefault('Cache_Control', 'no-store')
        for k, x in kepala.items():
            self.send_header(k.replace('_', '-'), x)
        self.end_headers(); self.wfile.write(b)

    def siapa(self):
        n = self.headers.get('X-Pengguna', '')
        return n if re.fullmatch(r'[a-z0-9]{2,20}', n) else None

    def sesi(self, pintu):
        try:
            t = SimpleCookie(self.headers.get('Cookie', '')).get('paser_' + pintu)
        except CookieError:
            t = None
        return t and t.value

    def tamu(self, pintu):
        """(nama, peran) dari kue sesi, atau None. Nama dari Nginx tidak pernah dipakai di pintu ini."""
        t = self.sesi(pintu)
        if not t:
            return None
        with KUNCI:
            a = db.execute('SELECT t.nama, t.peran FROM sesi s JOIN tamu t ON t.nama=s.nama WHERE s.k=? AND s.sampai>?', (sidik(t), int(time.time()))).fetchone()
        return a if a and pintu_untuk(a[1]) == pintu else None

    def kue(self, pintu, t, umur):
        return 'paser_%s=%s; Path=/%s/; Max-Age=%d; HttpOnly; Secure; SameSite=Lax' % (pintu, t, pintu, umur)

    def lihat_tamu(self, pintu, u):
        jalan, siapa = u.path[len(pintu) + 2:], self.tamu(pintu); admin = pintu == 'admin'; api = pintu != 'mitra'
        if jalan == 'data' and not api or jalan.startswith('api/') and api:
            if not siapa:
                return self.kirim(401, {'kode': 'not_granted'})
            q = parse_qs(u.query)
            try:
                sejak = int(q.get('v', ['-1'])[0])
            except ValueError:
                sejak = -1
            lahir = q.get('lahir', [''])[0]
            if not api:
                return self.kirim(200, baca_tamu(*siapa, sejak, lahir))
            if jalan == 'api/notif':
                return self.lihat_notif()
            if pintu == 'lepas':
                if jalan.startswith('api/foto/'):
                    with KUNCI:
                        punya = isi_lepas(siapa[0]).get('foto') == jalan[9:]
                    return self.lihat_foto(jalan[9:] if punya else '', False)
                return self.kirim(200, baca_lepas(siapa[0])) if jalan == 'api/data' else self.kirim(404, {'kode': 'not_found'})
            if not admin and jalan.startswith('api/foto/'):
                return self.lihat_foto(jalan[9:] if foto_kurir(siapa[0], jalan[9:]) else '', False)
            if not admin and jalan == 'api/riwayat':
                try:
                    return self.kirim(200, riwayat_kurir(siapa[0], q.get('bln', [''])[0]))
                except Salah as e:
                    return self.kirim(400, {'kode': str(e)})
            if not admin:
                return self.kirim(200, baca_kurir(siapa[0], sejak, lahir)) if jalan == 'api/data' else self.kirim(404, {'kode': 'not_found'})
            if jalan == 'api/pengantar':
                return self.kirim(200, daftar_kurir())
            if jalan == 'api/koin':
                return self.kirim(200, daftar_koin(False))
            if jalan == 'api/mitra-lepas':
                return self.kirim(200, {'lepas': stand_by()})
            if jalan == 'api/data':
                return self.kirim(200, baca_admin(siapa[0], sejak, lahir))
            if jalan == 'api/siapa':
                return self.kirim(200, {'nama': siapa[0]})
            if jalan.startswith('api/foto/'):
                return self.lihat_foto(jalan[9:], False)
            if jalan == 'api/kpi':
                return self.lihat_kpi(q, siapa[0])
            return self.kirim(404, {'kode': 'not_found'})
        berkas = pintu + ('/index.html' if siapa else '/masuk.html') if not jalan else pintu + '/' + jalan if jalan in ('app.js', 'masuk.js', 'manifest.json') else jalan
        if jalan and not UMUM.fullmatch(jalan) and not (api and jalan == 'manifest.json') and not (siapa and {'admin': KHUSUS_ADMIN, 'kurir': KHUSUS_KURIR, 'lepas': KHUSUS_LEPAS, 'mitra': KHUSUS}[pintu].fullmatch(jalan)):
            return self.kirim(404, {'kode': 'not_found'})
        try:
            with open(os.path.join(HALAMAN, berkas), 'rb') as f:
                b = f.read()
        except OSError:
            return self.kirim(404, {'kode': 'not_found'})
        return self.kirim(200, b, JENIS[os.path.splitext(berkas)[1]], Cache_Control='private, max-age=31536000' if jalan and u.query or jalan[:4] in ('huru', 'ikon', 'aset') else 'private, max-age=86400' if jalan[:5] == 'baca/' else 'no-store')

    def pelanggan(self):
        t = self.sesi('akun')
        if not t:
            return None
        with KUNCI:
            a = db.execute('SELECT p.hp FROM sesip s JOIN pelanggan p ON p.hp=s.hp WHERE s.k=? AND s.sampai>?', (sidik(t), int(time.time()))).fetchone()
        return a and a[0]

    def lihat_akun(self, u):
        """pintu pelanggan. Halamannya terbuka untuk mendaftar; datanya hanya milik nomor yang sedang masuk"""
        jalan = u.path[6:]
        if jalan.startswith('api/'):
            hp = self.pelanggan()
            if jalan == 'api/siapa':  # untuk website dan aplikasi pemesanan: nama dan saldo yang sama di kedua menu
                if not hp:
                    return self.kirim(200, {'masuk': 0})
                with KUNCI:
                    return self.kirim(200, {'masuk': 1, 'hp': hp, 'nama': db.execute('SELECT nama FROM pelanggan WHERE hp=?', (hp,)).fetchone()[0], 'saldo': saldo_koin(hp)})
            if not hp:
                return self.kirim(401, {'kode': 'not_granted'})
            return self.kirim(200, baca_pelanggan(hp)) if jalan == 'api/data' else self.kirim(404, {'kode': 'not_found'})
        if jalan and not UMUM_AKUN.fullmatch(jalan) and not (UMUM.fullmatch(jalan) and jalan != 'masuk.js'):
            return self.kirim(404, {'kode': 'not_found'})
        berkas = 'akun/' + (jalan or 'index.html') if not jalan or UMUM_AKUN.fullmatch(jalan) else jalan
        try:
            with open(os.path.join(HALAMAN, berkas), 'rb') as f:
                b = f.read()
        except OSError:
            return self.kirim(404, {'kode': 'not_found'})
        return self.kirim(200, b, JENIS[os.path.splitext(berkas)[1]], Cache_Control='private, max-age=31536000' if jalan and u.query or jalan[:4] in ('huru', 'ikon') else 'no-store')

    def kirim_akun(self):
        jalan = self.path[6:]
        if self.headers.get('Sec-Fetch-Site', 'same-origin') != 'same-origin' or self.headers.get('X-Akun') != '1':
            return self.kirim(403, {'kode': 'not_granted'})
        try:
            if jalan == 'daftar':
                return self.kirim(200, daftar_pelanggan(self.isi(1000)))
            if jalan == 'api/status':
                return self.kirim(200, status_pendaftar(self.isi(1000)))
            if jalan == 'masuk':
                t = masuk_pelanggan(self.isi(1000)); return self.kirim(200, {'ok': 1}, Set_Cookie=self.kue('akun', t, SESI_PELANGGAN * 86400))
            if jalan == 'keluar':
                t = self.sesi('akun')
                if t:
                    with KUNCI:
                        db.execute('DELETE FROM sesip WHERE k=?', (sidik(t),))
                return self.kirim(200, {'ok': 1}, Set_Cookie=self.kue('akun', '', 0))
            hp = self.pelanggan()
            if not hp:
                raise Salah('not_granted')
            if jalan == 'api/topup':
                return self.kirim(200, minta_topup(hp, self.isi(1_700_000)))
            if jalan == 'api/bayar':
                return self.kirim(200, bayar_koin(hp, self.isi(1000)))
            self.kirim(404, {'kode': 'not_found'})
        except Salah as e:
            self.kirim({'not_granted': 401, 'terkunci': 423, 'berubah': 409, 'saldo_kurang': 409, 'quota_exceeded': 429}.get(str(e), 400), dict({'kode': str(e)}, **({'menit': e.menit} if hasattr(e, 'menit') else {})))
        except (ValueError, RecursionError):
            self.kirim(400, {'kode': 'invalid_argument'})
        except (sqlite3.Error, OSError) as e:
            print('gagal di akun pelanggan:', type(e).__name__, e, file=sys.stderr, flush=True)
            self.kirim(503, {'kode': 'unavailable'})

    def lihat_kpi(self, q, hanya=None):
        try:
            return self.kirim(200, kpi(q.get('d', [''])[0], hanya))
        except Salah as e:
            return self.kirim(400, {'kode': str(e)})

    def lihat_foto(self, kode, umum):
        b = buka_foto(kode, umum)
        if b is None:
            return self.kirim(404, HABIS, JENIS['.html'])
        return self.kirim(200, b, 'image/jpeg', Cache_Control='private, max-age=300', Content_Disposition='inline; filename="paket-paser-express.jpg"')

    def terima_foto(self, lepas=''):
        n = int(self.headers.get('Content-Length') or 0)
        if not 100 < n <= MAKS_FOTO or self.headers.get('Content-Type') != 'image/jpeg':
            raise Salah('invalid_argument')
        b = self.rfile.read(n)
        return self.kirim(200, foto_unit(lepas, b) if lepas else simpan_foto(b))

    def unduh_lengkap(self, kode):
        with KUNCI:
            q = UNDUH.get(kode)
        if not q or q[2] < time.time() or q[0] != self.siapa():
            return self.kirim(404, b'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Cadangan</title><p style="font:700 18px/1.5 sans-serif;padding:24px">Tautan cadangannya sudah habis. Tutup halaman ini, lalu siapkan lagi dari Atur.</p>', JENIS['.html'])
        if not unduh_jalan.acquire(blocking=False):
            return self.kirim(429, {'kode': 'sibuk'})
        p = None
        try:
            with tempfile.TemporaryDirectory() as tmp:
                F = isi_cadangan(tmp)
                # panjangnya dihitung dulu, supaya HP tahu kalau unduhannya terputus di tengah
                n = -(-(sum(512 + -(-u // 512) * 512 for _, _, u in F) + 1024) // 10240) * 10240
                p = subprocess.Popen(['openssl', 'enc', '-aes-256-cbc', '-pbkdf2', '-iter', '600000', '-salt', '-pass', 'env:SANDI'], stdin=subprocess.PIPE, stdout=subprocess.PIPE, env=dict(os.environ, SANDI=q[1]))

                def isi():
                    try:
                        with tarfile.open(mode='w|', fileobj=p.stdin, format=tarfile.USTAR_FORMAT) as t:
                            for nama, alamat, u in F:
                                i = tarfile.TarInfo(nama); i.size, i.mtime = u, int(time.time())
                                with open(alamat, 'rb') as f:
                                    t.addfile(i, f)
                        p.stdin.close()
                    except (OSError, ValueError) as e:
                        print('cadangan gagal:', type(e).__name__, file=sys.stderr, flush=True); p.kill()
                w = threading.Thread(target=isi, daemon=True); w.start()
                self.send_response(200)
                for k, x in (('Content-Type', 'application/octet-stream'), ('Content-Length', str(16 + (n // 16 + 1) * 16)), ('Cache-Control', 'no-store'), ('Content-Disposition', 'attachment; filename="cadangan-paser-%s.paser"' % datetime.now(WITA).strftime('%Y-%m-%d'))):
                    self.send_header(k, x)
                self.end_headers(); shutil.copyfileobj(p.stdout, self.wfile, 1 << 18); self.wfile.flush(); w.join()
                if p.wait() == 0:
                    with KUNCI:
                        db.execute("INSERT INTO tanda VALUES('unduh', ?) ON CONFLICT(k) DO UPDATE SET n=excluded.n", (sekarang(),))
        except OSError:
            self.close_connection = True  # unduhannya dibatalkan di HP
        finally:
            if p and p.poll() is None:
                p.kill(); p.wait()
            unduh_jalan.release()

    def lihat_notif(self):
        try:
            return self.kirim(200, {'kunci': kunci_notif()})
        except (OSError, subprocess.SubprocessError):
            return self.kirim(503, {'kode': 'unavailable'})

    def do_GET(self):
        u = urlsplit(self.path)
        if u.path.startswith('/akun/'):
            return self.lihat_akun(u)
        for pintu in ('mitra', 'admin', 'kurir', 'lepas'):
            if u.path.startswith('/' + pintu + '/'):
                return self.lihat_tamu(pintu, u)
        if u.path == '/dadakan':
            P = aturan()[1]; return self.kirim(200, {'jadwal': dadakan(), 'tarif': {k: P[k] for k in ('ong', 'ant', 'ong_random', 'ong_kec') if type(P.get(k)) in (int, float)}})
        if u.path.startswith('/foto/'):
            return self.lihat_foto(u.path[6:], not self.siapa())
        if not self.siapa():
            return self.kirim(403, {'kode': 'not_granted'})
        if u.path == '/data':
            q = parse_qs(u.query)
            try:
                sejak = int(q.get('v', ['-1'])[0])
            except ValueError:
                sejak = -1
            return self.kirim(200, baca(sejak, q.get('lahir', [''])[0]))
        if u.path.startswith('/cadangan-lengkap/'):
            return self.unduh_lengkap(u.path[18:])
        if u.path == '/cadangan-lengkap':
            return self.kirim(200, kabar_unduh())
        if u.path == '/terhapus':
            return self.kirim(200, {'daftar': terhapus()})
        if u.path == '/akun':
            return self.kirim(200, daftar_tamu())
        if u.path == '/pengantar':
            return self.kirim(200, daftar_kurir())
        if u.path == '/koin':
            return self.kirim(200, daftar_koin(True))
        if u.path == '/mitra-lepas':
            return self.kirim(200, {'lepas': stand_by()})
        if u.path == '/kpi':
            return self.lihat_kpi(parse_qs(u.query))
        if u.path == '/notif':
            return self.lihat_notif()
        if u.path == '/cadangan.csv':
            return self.kirim(200, unduhan(), 'text/csv; charset=utf-8', Content_Disposition='attachment; filename="finance-paser-express-%s.csv"' % datetime.now(WITA).strftime('%Y-%m-%d'))
        self.kirim(404, {'kode': 'not_found'})

    def isi(self, maks):
        n = int(self.headers.get('Content-Length') or 0)
        m = json.loads(self.rfile.read(n)) if 0 < n <= maks else None
        if not isinstance(m, dict):
            raise Salah('invalid_argument')
        return m

    def kirim_tamu(self, pintu):
        """mitra: hanya masuk dan keluar. admin, kurir, dan mitra lepas: ditambah menulis dan notifikasi"""
        jalan = self.path[len(pintu) + 2:]; api = (pintu, jalan) in (('admin', 'api/tulis'), ('admin', 'api/koin'), ('admin', 'api/foto'), ('admin', 'api/notif'), ('kurir', 'api/antar'), ('kurir', 'api/foto'), ('kurir', 'api/notif'), ('lepas', 'api/siap'), ('lepas', 'api/jawab'), ('lepas', 'api/foto'), ('lepas', 'api/notif'))
        if self.headers.get('Sec-Fetch-Site', 'same-origin') != 'same-origin' or self.headers.get('X-Finance' if api else 'X-Mitra') != '1':
            return self.kirim(403, {'kode': 'not_granted'})
        try:
            if api:
                siapa = self.tamu(pintu)
                if not siapa:
                    raise Salah('not_granted')
                if jalan == 'api/tulis':
                    return self.kirim(200, tulis_admin(siapa[0], self.isi(MAKS_KIRIM)))
                if jalan == 'api/foto':
                    return self.terima_foto(siapa[0] if pintu == 'lepas' else '')
                if jalan == 'api/koin':
                    return self.kirim(200, atur_koin('admin-' + siapa[0], self.isi(2000), False))
                if jalan == 'api/siap':
                    return self.kirim(200, atur_stand_by(siapa[0], self.isi(8000)))
                if jalan == 'api/jawab':
                    return self.kirim(200, jawab_lepas(siapa[0], self.isi(8000)))
                if jalan == 'api/antar':
                    return self.kirim(200, tulis_kurir(siapa[0], self.isi(8000)))
                return self.kirim(200, atur_notif(pintu + '-' + siapa[0], self.isi(8000)))
            if jalan == 'masuk':
                t = masuk_tamu(self.isi(1000), pintu); return self.kirim(200, {'ok': 1}, Set_Cookie=self.kue(pintu, t, SESI_HARI * 86400))
            if jalan == 'keluar':
                t = self.sesi(pintu)
                if t:
                    with KUNCI:
                        db.execute('DELETE FROM sesi WHERE k=?', (sidik(t),))
                return self.kirim(200, {'ok': 1}, Set_Cookie=self.kue(pintu, '', 0))
            self.kirim(404, {'kode': 'not_found'})
        except Salah as e:
            self.kirim({'not_granted': 401, 'pintu_lain': 409, 'berubah': 409, 'ada_order': 409}.get(str(e), 400), dict({'kode': str(e)}, **({'pintu': e.pintu} if hasattr(e, 'pintu') else {})))
        except (ValueError, RecursionError):
            self.kirim(400, {'kode': 'invalid_argument'})
        except (sqlite3.Error, OSError) as e:
            print('gagal masuk:', type(e).__name__, e, file=sys.stderr, flush=True)
            self.kirim(503, {'kode': 'unavailable'})

    def do_POST(self):
        if self.path.startswith('/akun/'):
            return self.kirim_akun()
        for pintu in ('mitra', 'admin', 'kurir', 'lepas'):
            if self.path.startswith('/' + pintu + '/'):
                return self.kirim_tamu(pintu)
        siapa = self.siapa()
        # kepala khusus ini tidak bisa dikirim situs lain, jadi halaman luar tidak bisa menulis memakai login yang masih terbuka
        if self.headers.get('Sec-Fetch-Site', 'same-origin') != 'same-origin' or (self.headers.get('X-Pesan') != '1' if self.path in ('/pesan', '/jastip', '/sewa') else self.headers.get('X-Kabar') != '1' if self.path == '/kabar' else not siapa or self.headers.get('X-Finance') != '1'):
            return self.kirim(403, {'kode': 'not_granted'})
        try:
            if self.path == '/pesan':
                baru = pesan(self.isi(8000)); self.kirim(200, {'ok': 1})
                if baru:
                    kabarkan()
            elif self.path == '/jastip':
                baru = jastip(self.isi(1_700_000)); self.kirim(200, {'ok': 1})
                if baru:
                    kabarkan()
            elif self.path == '/sewa':
                baru = sewa(self.isi(8000)); self.kirim(200, {'ok': 1})
                if baru:
                    kabarkan()
            elif self.path == '/kabar':
                self.kirim(200, jenis_kabar(self.isi(2000)))
            elif self.path == '/tulis':
                self.kirim(200, tulis_owner(siapa, self.isi(MAKS_KIRIM)))
            elif self.path == '/cadangan-lengkap':
                self.kirim(200, siapkan_unduh(siapa, self.isi(2000)))
            elif self.path == '/pulihkan':
                self.kirim(200, pulihkan(siapa, self.isi(60_000)))
            elif self.path == '/foto':
                self.terima_foto()
            elif self.path == '/akun':
                self.kirim(200, atur_tamu(self.isi(1000)))
            elif self.path == '/koin':
                self.kirim(200, atur_koin(siapa, self.isi(2000), True))
            elif self.path == '/notif':
                self.kirim(200, atur_notif(siapa, self.isi(8000)))
            else:
                raise Salah('invalid_argument')
        except Salah as e:
            self.kirim(429 if self.path == '/pesan' and str(e) == 'quota_exceeded' else 409 if str(e) in ('habis', 'berubah', 'saldo_kurang', 'ada_saldo') else 400, {'kode': str(e)})
        except (ValueError, RecursionError):
            self.kirim(400, {'kode': 'invalid_argument'})
        except (sqlite3.Error, OSError) as e:
            print('gagal menulis:', type(e).__name__, e, file=sys.stderr, flush=True)
            self.kirim(503, {'kode': 'unavailable'})


class Server(socketserver.ThreadingUnixStreamServer):
    daemon_threads, request_queue_size = True, 64


if __name__ == '__main__':
    if os.path.exists(SOKET):
        os.remove(SOKET)
    os.umask(0o117)
    s = Server(SOKET, Layan)
    os.umask(0o077)
    catat_koin(); threading.Thread(target=putar_bonus, daemon=True).start()
    s.serve_forever()
