#!/usr/bin/env python3
"""Penyimpan catatan Finance Paser Express. Hanya bisa dihubungi Nginx lewat soket di server ini; login diperiksa Nginx.
Pakai: layanan.py <folder data> <soket>"""
import base64, csv, hashlib, hmac, http.client, io, json, os, re, secrets, socketserver, sqlite3, subprocess, sys, threading, time
from datetime import date, datetime, timedelta, timezone
from http.cookies import CookieError, SimpleCookie
from http.server import BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlsplit

DATA, SOKET = sys.argv[1], sys.argv[2]
HALAMAN = sys.argv[3] if len(sys.argv) > 3 else '/var/lib/paser-finance/halaman'
WITA, KUNCI = timezone(timedelta(hours=8)), threading.RLock()
JALUR = re.compile(r'^(catatan/[a-z0-9-]{1,60}|atur/utama)$')
MAKS_KIRIM, MAKS_BERKAS, MAKS_SEMUA = 1_500_000, 3_000_000, 300_000_000

os.umask(0o077)
db = sqlite3.connect(os.path.join(DATA, 'buku.db'), check_same_thread=False, isolation_level=None)
db.executescript('''PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;
CREATE TABLE IF NOT EXISTS dok(jalur TEXT PRIMARY KEY, isi TEXT NOT NULL, v INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS riwayat(v INTEGER PRIMARY KEY, waktu TEXT NOT NULL, siapa TEXT NOT NULL, jalur TEXT NOT NULL, isi TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS tanda(k TEXT PRIMARY KEY, n TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS notif(alamat TEXT PRIMARY KEY, siapa TEXT NOT NULL, waktu TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS tamu(nama TEXT PRIMARY KEY, peran TEXT NOT NULL, garam BLOB NOT NULL, kunci BLOB NOT NULL, dibuat TEXT NOT NULL, masuk TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS sesi(k TEXT PRIMARY KEY, nama TEXT NOT NULL, sampai INTEGER NOT NULL);''')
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


def tulis(siapa, m):
    jalur, jenis, isi = m.get('jalur'), m.get('jenis'), m.get('isi')
    if not isinstance(jalur, str) or not JALUR.match(jalur) or jenis not in ('set', 'update') or not isinstance(isi, dict):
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
            baru = json.dumps(gabung(json.loads(ada[0]), isi) if ada else isi, ensure_ascii=False, separators=(',', ':'))
            if len(baru) > MAKS_BERKAS:
                raise Salah('quota_exceeded')
            v = versi() + 1
            db.execute('INSERT INTO dok VALUES(?,?,?) ON CONFLICT(jalur) DO UPDATE SET isi=excluded.isi, v=excluded.v', (jalur, baru, v))
            db.execute('INSERT INTO riwayat VALUES(?,?,?,?,?)', (v, datetime.now(WITA).isoformat(timespec='seconds'), siapa, jalur, json.dumps(isi, ensure_ascii=False, separators=(',', ':'))))
            db.execute('COMMIT')
        except BaseException:
            db.execute('ROLLBACK'); raise
    return {'v': v, 'isi': json.loads(baru)}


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
    with KUNCI:
        for (i,) in db.execute("SELECT isi FROM dok WHERE jalur LIKE 'catatan/%' AND instr(isi, ?)", ('"%s":{' % r['id'],)):
            if json.loads(i).get('rows', {}).get(r['id']):
                return False
        jalur = 'catatan/pesan-' + kini.strftime('%Y-%m-%d')
        ada = db.execute('SELECT isi FROM dok WHERE jalur=?', (jalur,)).fetchone()
        L = list(json.loads(ada[0]).get('rows', {}).values()) if ada else []
        if len(L) >= MAKS_HARI or sum(1 for q in L if q and q.get('hp') == hp) >= MAKS_NOMOR:
            raise Salah('quota_exceeded')
        tulis('aplikasi', {'jalur': jalur, 'jenis': 'set', 'isi': {'rows': {r['id']: r}}})
    return True


# ---- notifikasi HP (Web Push). Isinya kosong: HP hanya diberi tahu ada pesanan, data pemesan tidak lewat Google atau Apple.
KIRIM_KE = re.compile(r'https://((?:fcm|jmt17)\.googleapis\.com|(?:[a-z0-9-]+\.)*push\.apple\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)(/[\x21-\x7e]{1,900})')
PEM, ALAMAT = os.path.join(DATA, 'notif.pem'), 'https://paserexpress.web.id'
b64 = lambda b: base64.urlsafe_b64encode(b).rstrip(b'=').decode()
terakhir = [0.0]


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


def beri_tahu(hanya=None):
    """hasil: berapa HP yang menerima, berapa yang gagal"""
    with KUNCI:
        L = [a for (a,) in db.execute('SELECT alamat FROM notif')] if hanya is None else [hanya]
    ya = 0
    for a in L:
        try:
            k = dorong(a)
        except Exception as e:
            k = type(e).__name__
        if k in (404, 410):  # izinnya sudah dicabut di HP itu
            with KUNCI:
                db.execute('DELETE FROM notif WHERE alamat=?', (a,))
        elif k not in (200, 201, 202, 204):
            print('notifikasi gagal:', k, file=sys.stderr, flush=True)
        else:
            ya += 1
    return {'sampai': ya, 'gagal': len(L) - ya}


def kabarkan():
    # pesanan yang datang berdekatan cukup satu notifikasi
    if time.monotonic() - terakhir[0] > 8:
        terakhir[0] = time.monotonic(); threading.Thread(target=beri_tahu, daemon=True).start()


def atur_notif(siapa, m):
    a, aksi = m.get('alamat'), m.get('aksi')
    if not isinstance(a, str) or not KIRIM_KE.fullmatch(a) or aksi not in ('tambah', 'hapus', 'coba'):
        raise Salah('invalid_argument')
    if aksi == 'coba':
        return beri_tahu(a)
    with KUNCI:
        db.execute('DELETE FROM notif WHERE alamat=?', (a,))
        if aksi == 'tambah':
            db.execute('INSERT INTO notif VALUES(?,?,?)', (a, siapa, datetime.now(WITA).isoformat(timespec='seconds')))
            db.execute('DELETE FROM notif WHERE alamat NOT IN (SELECT alamat FROM notif ORDER BY waktu DESC, rowid DESC LIMIT 20)')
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
    for r in sorted((r for r in R.values() if r.get('kas') not in ('kontak', 'web')), key=lambda r: (str(r.get('d')), r.get('at') or 0)):
        a, p, b = (r.get(k) or 0 for k in ('amt', 'tax', 'fee'))
        w.writerow([r.get('d'), 'Masuk' if r.get('t') == 'in' else 'Keluar', aman(r.get('ref')), aman(r.get('name')), aman(r.get('cat')), a, p, b, a - p - b, r.get('total') or 0, aman(r.get('note')), aman(r.get('hp')), aman(r.get('bk')), 'ya' if r.get('mt') else '', r.get('sk') or 0, r.get('sm') or 0, aman(r.get('mod') or r.get('kas'))])
    return ('\ufeff' + o.getvalue()).encode()


# ---- akun investor dan mitra. Pintunya terpisah (/mitra/) dan hanya bisa membaca: tidak ada jalur tulis di sana.
# Yang dikirim disaring di sini, jadi nama, nomor, dan alamat penumpang tidak pernah sampai ke HP mereka.
PERAN = ('investor', 'hitam', 'silver')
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
            db.execute('DELETE FROM sesi WHERE nama=?', (nama,))
            if aksi == 'hapus':
                db.execute('DELETE FROM tamu WHERE nama=?', (nama,))
            else:
                db.execute('UPDATE tamu SET garam=?, kunci=? WHERE nama=?', (garam, kunci, nama))
    return dict(daftar_tamu(), **({} if aksi == 'hapus' else {'sandi': sandi, 'nama': nama}))


def masuk_tamu(m):
    nama, sandi = m.get('nama'), m.get('sandi')
    if not isinstance(nama, str) or not isinstance(sandi, str) or len(nama) > 40 or len(sandi) > 80:
        raise Salah('invalid_argument')
    nama = nama.strip().lower(); sandi = re.sub(r'[^a-z0-9]', '', sandi.lower()); sandi = '-'.join(sandi[i:i + 4] for i in range(0, len(sandi), 4))
    with KUNCI:
        a = db.execute('SELECT garam, kunci FROM tamu WHERE nama=?', (nama,)).fetchone()
    # nama yang tidak ada tetap dihitung, jadi lamanya jawaban tidak membocorkan nama akun
    cocok = hmac.compare_digest(peras(sandi, a[0] if a else b'0' * 16), a[1] if a else b'0' * 32)
    if not a or not cocok:
        raise Salah('not_granted')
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
        P, R = {}, {}
        for j, i in D:
            i = json.loads(i)
            if j == 'atur/utama':
                P = i.get('paket') if isinstance(i.get('paket'), dict) else {}
            else:
                for id, r in (i.get('rows') or {}).items():
                    x = saring(id, r, peran)
                    if x:
                        R[x['id']] = x
        boleh = ['hitam', 'silver'] if peran == 'investor' else [peran]
        o['dok'] = [{'jalur': 'atur/utama', 'v': v, 'isi': {'paket': {u + k: P[u + k] for u in boleh for k in ('_nama', '_kas', '_mitra') if u + k in P}}}, {'jalur': 'catatan/tamu', 'v': v, 'isi': {'rows': R}}]
    return o


JENIS = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2'}
UMUM = re.compile(r'(masuk\.js|(?:huruf|ikon)/[\w-]+\.(?:woff2|png))')
KHUSUS = re.compile(r'(app\.js|aset/[\w-]+\.webp)')


class Layan(BaseHTTPRequestHandler):
    server_version, sys_version, protocol_version, timeout = 'finance', '', 'HTTP/1.0', 30

    def address_string(self):
        return 'nginx'

    def log_message(self, *a):
        pass

    def kirim(self, kode, isi, jenis='application/json; charset=utf-8', **kepala):
        b = isi if isinstance(isi, bytes) else json.dumps(isi, ensure_ascii=False, separators=(',', ':')).encode()
        self.send_response(kode); self.send_header('Content-Type', jenis); self.send_header('Content-Length', str(len(b))); kepala.setdefault('Cache_Control', 'no-store')
        for k, x in kepala.items():
            self.send_header(k.replace('_', '-'), x)
        self.end_headers(); self.wfile.write(b)

    def siapa(self):
        n = self.headers.get('X-Pengguna', '')
        return n if re.fullmatch(r'[a-z0-9]{2,20}', n) else None

    def tamu(self):
        """(nama, peran) dari kue sesi, atau None. Nama dari Nginx tidak pernah dipakai di pintu ini."""
        try:
            t = SimpleCookie(self.headers.get('Cookie', '')).get('paser_mitra')
        except CookieError:
            t = None
        if not t:
            return None
        with KUNCI:
            return db.execute('SELECT t.nama, t.peran FROM sesi s JOIN tamu t ON t.nama=s.nama WHERE s.k=? AND s.sampai>?', (sidik(t.value), int(time.time()))).fetchone()

    def kue(self, t, umur):
        return 'paser_mitra=%s; Path=/mitra/; Max-Age=%d; HttpOnly; Secure; SameSite=Lax' % (t, umur)

    def lihat_tamu(self, u):
        jalan, siapa = u.path[7:], self.tamu()
        if jalan == 'data':
            if not siapa:
                return self.kirim(401, {'kode': 'not_granted'})
            q = parse_qs(u.query)
            try:
                sejak = int(q.get('v', ['-1'])[0])
            except ValueError:
                sejak = -1
            return self.kirim(200, baca_tamu(*siapa, sejak, q.get('lahir', [''])[0]))
        berkas = ('mitra/index.html' if siapa else 'mitra/masuk.html') if not jalan else 'mitra/' + jalan if jalan in ('app.js', 'masuk.js') else jalan
        if jalan and not UMUM.fullmatch(jalan) and not (siapa and KHUSUS.fullmatch(jalan)):
            return self.kirim(404, {'kode': 'not_found'})
        try:
            with open(os.path.join(HALAMAN, berkas), 'rb') as f:
                b = f.read()
        except OSError:
            return self.kirim(404, {'kode': 'not_found'})
        return self.kirim(200, b, JENIS[os.path.splitext(berkas)[1]], Cache_Control='private, max-age=31536000' if jalan and u.query or jalan[:4] in ('huru', 'ikon', 'aset') else 'no-store')

    def do_GET(self):
        u = urlsplit(self.path)
        if u.path.startswith('/mitra/'):
            return self.lihat_tamu(u)
        if not self.siapa():
            return self.kirim(403, {'kode': 'not_granted'})
        if u.path == '/data':
            q = parse_qs(u.query)
            try:
                sejak = int(q.get('v', ['-1'])[0])
            except ValueError:
                sejak = -1
            return self.kirim(200, baca(sejak, q.get('lahir', [''])[0]))
        if u.path == '/akun':
            return self.kirim(200, daftar_tamu())
        if u.path == '/notif':
            try:
                return self.kirim(200, {'kunci': kunci_notif()})
            except (OSError, subprocess.SubprocessError):
                return self.kirim(503, {'kode': 'unavailable'})
        if u.path == '/cadangan.csv':
            return self.kirim(200, unduhan(), 'text/csv; charset=utf-8', Content_Disposition='attachment; filename="finance-paser-express-%s.csv"' % datetime.now(WITA).strftime('%Y-%m-%d'))
        self.kirim(404, {'kode': 'not_found'})

    def isi(self, maks):
        n = int(self.headers.get('Content-Length') or 0)
        m = json.loads(self.rfile.read(n)) if 0 < n <= maks else None
        if not isinstance(m, dict):
            raise Salah('invalid_argument')
        return m

    def kirim_tamu(self):
        """hanya masuk dan keluar"""
        if self.headers.get('Sec-Fetch-Site', 'same-origin') != 'same-origin' or self.headers.get('X-Mitra') != '1':
            return self.kirim(403, {'kode': 'not_granted'})
        try:
            if self.path == '/mitra/masuk':
                t = masuk_tamu(self.isi(1000)); return self.kirim(200, {'ok': 1}, Set_Cookie=self.kue(t, SESI_HARI * 86400))
            if self.path == '/mitra/keluar':
                try:
                    t = SimpleCookie(self.headers.get('Cookie', '')).get('paser_mitra')
                except CookieError:
                    t = None
                if t:
                    with KUNCI:
                        db.execute('DELETE FROM sesi WHERE k=?', (sidik(t.value),))
                return self.kirim(200, {'ok': 1}, Set_Cookie=self.kue('', 0))
            self.kirim(404, {'kode': 'not_found'})
        except Salah as e:
            self.kirim(401 if str(e) == 'not_granted' else 400, {'kode': str(e)})
        except (ValueError, RecursionError):
            self.kirim(400, {'kode': 'invalid_argument'})
        except (sqlite3.Error, OSError) as e:
            print('gagal masuk:', type(e).__name__, e, file=sys.stderr, flush=True)
            self.kirim(503, {'kode': 'unavailable'})

    def do_POST(self):
        if self.path.startswith('/mitra/'):
            return self.kirim_tamu()
        siapa = self.siapa()
        # kepala khusus ini tidak bisa dikirim situs lain, jadi halaman luar tidak bisa menulis memakai login yang masih terbuka
        if self.headers.get('Sec-Fetch-Site', 'same-origin') != 'same-origin' or (self.headers.get('X-Pesan') != '1' if self.path == '/pesan' else not siapa or self.headers.get('X-Finance') != '1'):
            return self.kirim(403, {'kode': 'not_granted'})
        try:
            if self.path == '/pesan':
                baru = pesan(self.isi(8000)); self.kirim(200, {'ok': 1})
                if baru:
                    kabarkan()
            elif self.path == '/tulis':
                self.kirim(200, tulis(siapa, self.isi(MAKS_KIRIM)))
            elif self.path == '/akun':
                self.kirim(200, atur_tamu(self.isi(1000)))
            elif self.path == '/notif':
                self.kirim(200, atur_notif(siapa, self.isi(8000)))
            else:
                raise Salah('invalid_argument')
        except Salah as e:
            self.kirim(429 if self.path == '/pesan' and str(e) == 'quota_exceeded' else 400, {'kode': str(e)})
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
    s.serve_forever()
