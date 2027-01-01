#!/bin/bash
# Mengembalikan semua data Finance dari cadangan lengkap yang diunduh di Atur.
# Pakai: bash /root/pulihkan.sh /alamat/berkas.paser
# Data yang sekarang tidak dihapus, hanya dipindahkan ke data-sebelum-<waktu>.
I=/var/lib/paser-finance; B=$1; K=
batal() { echo "$1"; echo "TIDAK ADA YANG DIUBAH"; exit 1; }
trap '[ -n "$K" ] && rm -rf "$K"' EXIT
[ -s "$B" ] || batal "Berkas cadangannya tidak ketemu"
[ -d $I/data ] || batal "Finance belum terpasang di server ini. Pasang dulu, lalu ulangi"
K=$(mktemp -d $I/pulih.XXXXXX) || batal "Folder sementara tidak bisa dibuat"
printf 'Ketik sandi cadangannya (tidak terlihat): '; IFS= read -rs SANDI || exit 1; echo; export SANDI
mkdir $K/data
openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -pass env:SANDI -in "$B" 2>/dev/null | tar -x --no-same-owner --no-same-permissions -C $K/data -f - 2>/dev/null
[ "${PIPESTATUS[0]}${PIPESTATUS[1]}" = 00 ] || batal "Sandinya salah, atau berkasnya rusak"
unset SANDI
python3 -I - $K/data <<'P' || batal "Isi cadangannya tidak lengkap"
import json, os, sqlite3, sys
d = sys.argv[1]; t = json.load(open(d + '/cadangan.json')); b = sqlite3.connect(d + '/buku.db')
n = sum(1 for (i,) in b.execute("SELECT isi FROM dok WHERE jalur LIKE 'catatan/%'") for r in (json.loads(i).get('rows') or {}).values() if r)
f = len(os.listdir(d + '/foto')) if os.path.isdir(d + '/foto') else 0
if b.execute('PRAGMA integrity_check').fetchone()[0] != 'ok' or n != t['catatan'] or f != t['foto']: sys.exit(1)
b.execute("DELETE FROM tanda WHERE k='lahir'"); b.commit(); b.close()  # semua HP mengambil ulang isinya
os.remove(d + '/cadangan.json'); print('Cadangan dibuat: %s\nIsinya: %d catatan, %d foto' % (t['waktu'][:16].replace('T', ' '), n, f))
P
printf 'Ganti data sekarang dengan isi cadangan ini? Ketik YA: '; read -r J; [ "$J" = YA ] || batal "Dibatalkan"
L=$I/data-sebelum-$(date +%Y%m%d-%H%M%S)
chown -R paserfinance:www $K/data; chmod -R u=rwX,go= $K/data
systemctl stop paser-finance
mv $I/data $L && mv $K/data $I/data || { [ -d $I/data ] || mv $L $I/data; systemctl start paser-finance; batal "Gagal memindahkan data, data lama dikembalikan"; }
[ -d $L/cadangan ] && cp -a $L/cadangan $I/data/
systemctl start paser-finance; sleep 2
if [ "$(curl -s -o /dev/null -w '%{http_code}' --unix-socket /run/paser-finance/api.sock -H 'X-Pengguna: paser' http://x/data)" = 200 ]; then
  echo "DATA SUDAH KEMBALI"; echo "Data sebelumnya disimpan di $L"
else
  systemctl stop paser-finance; mv $I/data $L.gagal; mv $L $I/data; systemctl start paser-finance; echo "GAGAL, data sebelumnya sudah dikembalikan"; exit 1
fi
