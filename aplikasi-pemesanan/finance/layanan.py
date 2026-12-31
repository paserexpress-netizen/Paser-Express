#!/usr/bin/env python3
"""Penyimpan catatan Finance Paser Express. Hanya bisa dihubungi Nginx lewat soket di server ini; login diperiksa Nginx.
Pakai: layanan.py <folder data> <soket>"""
import csv, io, json, os, re, socketserver, sqlite3, sys, threading, time
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlsplit

DATA, SOKET = sys.argv[1], sys.argv[2]
WITA, KUNCI = timezone(timedelta(hours=8)), threading.Lock()
JALUR = re.compile(r'^(catatan/[a-z0-9-]{1,60}|atur/utama)$')
MAKS_KIRIM, MAKS_BERKAS, MAKS_SEMUA = 1_500_000, 3_000_000, 300_000_000

os.umask(0o077)
db = sqlite3.connect(os.path.join(DATA, 'buku.db'), check_same_thread=False, isolation_level=None)
db.executescript('''PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;
CREATE TABLE IF NOT EXISTS dok(jalur TEXT PRIMARY KEY, isi TEXT NOT NULL, v INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS riwayat(v INTEGER PRIMARY KEY, waktu TEXT NOT NULL, siapa TEXT NOT NULL, jalur TEXT NOT NULL, isi TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS tanda(k TEXT PRIMARY KEY, n TEXT NOT NULL);''')
db.execute('INSERT OR IGNORE INTO tanda VALUES("lahir", ?)', (os.urandom(6).hex(),))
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
    for r in sorted((r for r in R.values() if r.get('kas') != 'kontak'), key=lambda r: (str(r.get('d')), r.get('at') or 0)):
        a, p, b = (r.get(k) or 0 for k in ('amt', 'tax', 'fee'))
        w.writerow([r.get('d'), 'Masuk' if r.get('t') == 'in' else 'Keluar', aman(r.get('ref')), aman(r.get('name')), aman(r.get('cat')), a, p, b, a - p - b, r.get('total') or 0, aman(r.get('note')), aman(r.get('hp')), aman(r.get('bk')), 'ya' if r.get('mt') else '', r.get('sk') or 0, r.get('sm') or 0, aman(r.get('mod') or r.get('kas'))])
    return ('\ufeff' + o.getvalue()).encode()


class Layan(BaseHTTPRequestHandler):
    server_version, sys_version, protocol_version, timeout = 'finance', '', 'HTTP/1.0', 30

    def address_string(self):
        return 'nginx'

    def log_message(self, *a):
        pass

    def kirim(self, kode, isi, jenis='application/json; charset=utf-8', **kepala):
        b = isi if isinstance(isi, bytes) else json.dumps(isi, ensure_ascii=False, separators=(',', ':')).encode()
        self.send_response(kode); self.send_header('Content-Type', jenis); self.send_header('Content-Length', str(len(b))); self.send_header('Cache-Control', 'no-store')
        for k, x in kepala.items():
            self.send_header(k.replace('_', '-'), x)
        self.end_headers(); self.wfile.write(b)

    def siapa(self):
        n = self.headers.get('X-Pengguna', '')
        return n if re.fullmatch(r'[a-z0-9]{2,20}', n) else None

    def do_GET(self):
        u = urlsplit(self.path)
        if not self.siapa():
            return self.kirim(403, {'kode': 'not_granted'})
        if u.path == '/data':
            q = parse_qs(u.query)
            try:
                sejak = int(q.get('v', ['-1'])[0])
            except ValueError:
                sejak = -1
            return self.kirim(200, baca(sejak, q.get('lahir', [''])[0]))
        if u.path == '/cadangan.csv':
            return self.kirim(200, unduhan(), 'text/csv; charset=utf-8', Content_Disposition='attachment; filename="finance-paser-express-%s.csv"' % datetime.now(WITA).strftime('%Y-%m-%d'))
        self.kirim(404, {'kode': 'not_found'})

    def do_POST(self):
        siapa = self.siapa()
        # kepala khusus ini tidak bisa dikirim situs lain, jadi halaman luar tidak bisa menulis memakai login yang masih terbuka
        if not siapa or self.headers.get('X-Finance') != '1' or self.headers.get('Sec-Fetch-Site', 'same-origin') != 'same-origin':
            return self.kirim(403, {'kode': 'not_granted'})
        try:
            n = int(self.headers.get('Content-Length') or 0)
            if self.path != '/tulis' or not 0 < n <= MAKS_KIRIM:
                raise Salah('invalid_argument')
            m = json.loads(self.rfile.read(n))
            if not isinstance(m, dict):
                raise Salah('invalid_argument')
            self.kirim(200, tulis(siapa, m))
        except Salah as e:
            self.kirim(400, {'kode': str(e)})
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
