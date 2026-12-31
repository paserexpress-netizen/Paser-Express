#!/usr/bin/env python3
"""Menghitung pengunjung dari catatan Nginx. Yang disimpan hanya angka per hari; alamat IP tidak pernah ditulis.
Pakai: hitung.py <catatan nginx> <data.json>"""
import json, os, re, sys, time
from datetime import datetime, timedelta, timezone
from urllib.parse import parse_qsl, urlsplit

LOG, KE = sys.argv[1], sys.argv[2]
WITA = timezone(timedelta(hours=8))
BARIS = re.compile(r'^(\S+) \S+ \S+ \[([^\]]+)\] "(?:GET) (\S+) [^"]*" (\d{3}) \S+ "((?:[^"\\]|\\.)*)" "((?:[^"\\]|\\.)*)"')
BOT = re.compile(r'bot|crawl|spider|slurp|headless|lighthouse|curl|wget|python|scan|zgrab|facebookexternalhit|preview|monitor|^-?$', re.I)
KOTA = {'grogot', 'balikpapan', 'samarinda', 'penajam', 'batukajang', 'banjarmasin'}
GAME = {'antar', 'tebak', 'pasang'}
SUMBER = [('Instagram', r'instagram|^ig$'), ('TikTok', r'tiktok|musical_ly|bytedance|trill'), ('Facebook', r'facebook|^fb$|fban|fbav|messenger'),
          ('WhatsApp', r'whatsapp|^wa$|wa\.me'), ('Google', r'(^|\.)google\.|googlequicksearchbox|^google$'), ('YouTube', r'youtu')]


def asal(d, ua):
    d = d.lower()
    for teks in (d, ua.lower()):
        for nama, pola in SUMBER:
            if re.search(pola, teks):
                return nama
    return d if re.fullmatch(r'[a-z0-9][a-z0-9.-]{1,38}', d) else 'Langsung'


def baca():
    with open(LOG, encoding='utf-8', errors='replace') as f:
        for b in f:
            if '/jejak.txt?' not in b and '"GET / ' not in b and '"GET /?' not in b and '"GET /pesan/' not in b:
                continue
            m = BARIS.match(b)
            if not m or m[4] not in ('200', '304') or BOT.search(m[6]):
                continue
            try:
                w = datetime.strptime(m[2], '%d/%b/%Y:%H:%M:%S %z').astimezone(WITA)
                u = urlsplit(m[3])
            except ValueError:
                continue
            yield m[1] + '|' + m[6], w, u.path, dict(parse_qsl(u.query)), m[5], m[6]


def hitung():
    semua = list(baca())
    mulai = min((w for _, w, p, q, _, _ in semua if p == '/jejak.txt' and q.get('e') == 'buka'), default=None)
    # sebelum pencatat dipasang: orang sungguhan dikenali dari huruf dan gambar yang ikut dimuat
    asli = {o for o, _, p, _, _, _ in semua if p.endswith(('.woff2', '.webp'))}
    H = {}

    def ambil(w):
        return H.setdefault(w.strftime('%Y-%m-%d'), {k: set() for k in ('orang', 'web', 'app', 'cari', 'pesan', 'chat', 'game')} | {'rute': {}, 'dari': {}, 'jam': {}})

    def datang(h, o, w, hal, d, ua):
        if o not in h['orang']:
            h['dari'].setdefault(asal(d, ua), set()).add(o)
        h['orang'].add(o); h[hal].add(o); h['jam'].setdefault(w.hour, set()).add(o)

    for o, w, p, q, ref, ua in semua:
        if p == '/jejak.txt':
            e = q.get('e')
            if e == 'buka' and q.get('h') in ('web', 'app'):
                datang(ambil(w), o, w, q['h'], q.get('d', ''), ua)
            elif e == 'cari':
                r = q.get('r', '').split('-')
                if len(r) == 2 and set(r) <= KOTA and r[0] != r[1]:
                    h = ambil(w); h['cari'].add(o); h['rute'].setdefault('-'.join(r), set()).add(o)
            elif e in ('pesan', 'chat') or (e == 'game' and q.get('r') in GAME):
                ambil(w)[e].add(o)
        elif p in ('/', '/pesan/') and o in asli and (mulai is None or w < mulai):
            t = urlsplit(ref).hostname or ''
            datang(ambil(w), o, w, 'web' if p == '/' else 'app', '' if t.endswith('paserexpress.web.id') else t, ua)

    def rapi(v):
        if isinstance(v, set):
            return len(v)
        return {str(k): len(x) for k, x in sorted(v.items(), key=lambda a: (-len(a[1]), str(a[0])))[:24]}
    return {t: {k: rapi(v) for k, v in h.items()} for t, h in H.items()}


try:
    with open(KE, encoding='utf-8') as f:
        lama = json.load(f)
except (OSError, ValueError):
    lama = {}
hari = lama.get('hari', {})
for t, h in hitung().items():
    # catatan server kadang dipotong; hari yang sudah pernah dihitung lebih lengkap tidak ditimpa
    if t not in hari or sum(h[k] for k in ('orang', 'app', 'cari', 'pesan', 'chat', 'game')) >= sum(hari[t][k] for k in ('orang', 'app', 'cari', 'pesan', 'chat', 'game')):
        hari[t] = h
hari = dict(sorted(hari.items())[-400:])
sementara = KE + '.baru'
with open(sementara, 'w', encoding='utf-8') as f:
    json.dump({'dibuat': int(time.time()), 'hari': hari}, f, separators=(',', ':'))
os.chmod(sementara, 0o644)
os.replace(sementara, KE)
