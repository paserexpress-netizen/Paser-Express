#!/bin/bash
# Memasang halaman statistik di server. Aman dijalankan berulang; "pasang.sh sandi" membuat kata sandi baru.
D=paserexpress.web.id; W=/www/wwwroot/$D; V=/www/server/panel/vhost
C=$V/nginx/$D.conf; R=$V/rewrite/$D.conf; N=/www/server/nginx/sbin/nginx
SINI=$(cd "$(dirname "$0")" && pwd); A=/root/paser-statistik; I=/var/lib/paser-statistik
rm -rf "$W/_server"
[ -s "$W/statistik/index.html" ] || { echo "HALAMAN STATISTIK BELUM ADA, pasang zip terbaru dulu"; exit 1; }
[ -f "$C" ] || { echo "PENGATURAN WEBSITE TIDAK KETEMU"; exit 1; }
L=$(grep -E '^[[:space:]]*access_log' "$C" | grep -v /dev/null | grep -v ' off' | head -1 | awk '{print $2}' | tr -d ';')
[ -n "$L" ] || L=/www/wwwlogs/$D.log

mkdir -p "$A" "$I"; chmod 700 "$A"; chmod 755 "$I"
[ "$SINI" = "$A" ] || cp "$SINI/hitung.py" "$SINI/pasang.sh" "$A/"

SANDI=
if [ ! -s "$I/kunci" ] || [ "$1" = sandi ]; then
  SANDI=$(head -c 4000 /dev/urandom | LC_ALL=C tr -dc 'a-hjkmnp-z2-9' | head -c 16 | sed 's/..../&-/g;s/-$//')
  LAIN=$(grep -v '^paser:' "$I/kunci" 2>/dev/null)
  printf '%s\n' "$LAIN" "paser:$(printf '%s' "$SANDI" | openssl passwd -apr1 -stdin)" | grep . > "$I/kunci"
fi
chown root:www "$I/kunci" 2>/dev/null; chmod 640 "$I/kunci"

touch "$R"
if ! grep -q PASER-STATISTIK "$R"; then
  cp "$R" /root/$D.rewrite.sebelum-statistik
  cat >> "$R" <<'X'
# PASER-STATISTIK
location = /statistik { return 301 /statistik/; }
location = /statistik/data.json { auth_basic "Statistik Paser Express"; auth_basic_user_file /var/lib/paser-statistik/kunci; expires -1; access_log off; alias /var/lib/paser-statistik/data.json; }
location ^~ /statistik/ { auth_basic "Statistik Paser Express"; auth_basic_user_file /var/lib/paser-statistik/kunci; expires -1; access_log off; }
location = /jejak.txt { expires -1; }
location ^~ /_server { return 404; }
# PASER-STATISTIK-SELESAI
X
  if $N -t >/tmp/cek-nginx 2>&1; then $N -s reload 2>/dev/null; sleep 2
  else cat /tmp/cek-nginx; cp /root/$D.rewrite.sebelum-statistik "$R"; echo "STATISTIK GAGAL DIPASANG, pengaturan lama dikembalikan"; exit 1; fi
fi

echo "*/5 * * * * root /usr/bin/python3 $A/hitung.py $L $I/data.json >/dev/null 2>&1" > /etc/cron.d/paser-statistik
chmod 644 /etc/cron.d/paser-statistik
jalan() { pgrep -x cron >/dev/null || pgrep -x crond >/dev/null; }
command -v cron >/dev/null || command -v crond >/dev/null || { apt-get install -y cron || yum install -y cronie; } >/dev/null 2>&1
jalan || { systemctl enable --now cron || systemctl enable --now crond; } >/dev/null 2>&1

kode() { curl -s -o /dev/null -w '%{http_code}' "https://$D$1"; }
T=uji$RANDOM$RANDOM; curl -s -o /dev/null "https://$D/jejak.txt?e=$T"; sleep 1
[ -f "$L" ] && python3 "$A/hitung.py" "$L" "$I/data.json"
echo; echo "== STATISTIK =="
tanpa=$(kode /statistik/); data=$(kode /statistik/data.json); ok=1
echo "tanpa kata sandi: $tanpa dan $data (harus 401)"; [ "$tanpa$data" = 401401 ] || ok=0
if tail -n 2000 "$L" 2>/dev/null | grep -q "$T"; then echo "catatan kunjungan: jalan"; else echo "catatan kunjungan: TIDAK MASUK ke $L"; ok=0; fi
if [ -s "$I/data.json" ]; then echo "hitungan: jalan"; else echo "hitungan: GAGAL"; ok=0; fi
if jalan; then echo "hitung ulang tiap 5 menit: jalan"; else echo "hitung ulang tiap 5 menit: BELUM"; ok=0; fi
if [ -n "$SANDI" ]; then
  masuk=$(printf 'user = "paser:%s"\n' "$SANDI" | curl -s -K - -o /dev/null -w '%{http_code}' "https://$D/statistik/data.json")
  echo "dengan kata sandi: $masuk (harus 200)"; [ "$masuk" = 200 ] || ok=0
fi
[ $ok = 1 ] && echo "STATISTIK SIAP" || echo "STATISTIK BELUM BERES"
if [ -n "$SANDI" ]; then
  echo; echo "SIMPAN INI, JANGAN DIFOTO:"; echo "  alamat   : https://$D/statistik/"; echo "  nama     : paser"; echo "  kata sandi: $SANDI"
fi
[ -f "$SINI/finance/pasang.sh" ] && bash "$SINI/finance/pasang.sh"
exit 0
