#!/bin/bash
# Memasang Finance di /finance/. Aman dijalankan berulang: catatan dan akun yang sudah ada tidak disentuh.
D=paserexpress.web.id; V=/www/server/panel/vhost; C=$V/nginx/$D.conf; R=$V/rewrite/$D.conf; B=$V/nginx/0.paser-batas.conf; N=/www/server/nginx/sbin/nginx
SINI=$(cd "$(dirname "$0")" && pwd); I=/var/lib/paser-finance; O=/opt/paser-finance; U=/etc/systemd/system/paser-finance.service
echo; echo "== FINANCE =="
batal() { echo "$1"; echo "FINANCE BELUM BERES, website dan statistik tidak terganggu"; exit 1; }
[ -f "$C" ] || batal "Pengaturan website tidak ketemu"
[ -s "$SINI/halaman/index.html" ] && [ -s "$SINI/layanan.py" ] || batal "Berkas Finance tidak lengkap"
command -v systemctl >/dev/null || batal "Server ini tidak punya systemd"
id www >/dev/null 2>&1 || batal "Pengguna www tidak ada"
id paserfinance >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin paserfinance || batal "Pengguna layanan tidak bisa dibuat"

mkdir -p $I/data $O; chmod 755 $I $O; chown paserfinance $I/data; chmod 700 $I/data
cp "$SINI/layanan.py" $O/; chmod 644 $O/layanan.py
cp "$SINI/akun.sh" /root/akun.sh; chmod 700 /root/akun.sh
cp "$SINI/pulihkan.sh" /root/pulihkan.sh; chmod 700 /root/pulihkan.sh
rm -rf $I/halaman.baru; cp -r "$SINI/halaman" $I/halaman.baru; chown -R root:root $I/halaman.baru; chmod -R u=rwX,go=rX $I/halaman.baru
rm -rf $I/halaman.lama; [ -d $I/halaman ] && mv $I/halaman $I/halaman.lama; mv $I/halaman.baru $I/halaman; rm -rf $I/halaman.lama

SANDI=
if [ ! -s $I/kunci ]; then
  SANDI=$(head -c 4000 /dev/urandom | LC_ALL=C tr -dc 'a-hjkmnp-z2-9' | head -c 16 | sed 's/..../&-/g;s/-$//')
  ( umask 077; echo "paser:$(printf '%s' "$SANDI" | openssl passwd -apr1 -stdin)" > $I/kunci )
fi
chown root:www $I/kunci; chmod 640 $I/kunci

cat > $U <<X
[Unit]
Description=Penyimpan Finance Paser Express
After=local-fs.target
[Service]
User=paserfinance
Group=www
RuntimeDirectory=paser-finance
RuntimeDirectoryMode=0750
UMask=0077
ExecStart=/usr/bin/python3 $O/layanan.py $I/data /run/paser-finance/api.sock
Restart=always
RestartSec=2
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
PrivateDevices=yes
ReadWritePaths=$I/data
RestrictAddressFamilies=AF_UNIX AF_INET AF_INET6 AF_NETLINK
[Install]
WantedBy=multi-user.target
X
systemctl daemon-reload; systemctl enable paser-finance >/dev/null 2>&1; systemctl restart paser-finance || batal "Layanan tidak mau jalan"

touch "$R"; cp "$R" /root/$D.rewrite.sebelum-finance; ADA=0; [ -f "$B" ] && ADA=1
sed -i '/^# PASER-FINANCE$/,/^# PASER-FINANCE-SELESAI$/d' "$R"
printf '%s\n' 'limit_req_zone $binary_remote_addr zone=paserbatas:5m rate=180r/m;' 'limit_req_zone $binary_remote_addr zone=paserpesan:2m rate=6r/m;' 'limit_req_zone $binary_remote_addr zone=pasermasuk:2m rate=10r/m;' > "$B"
cat >> "$R" <<'X'
# PASER-FINANCE
location = /finance { return 301 /finance/; }
location ^~ /finance/ { auth_basic "Finance Paser Express"; auth_basic_user_file /var/lib/paser-finance/kunci; limit_req zone=paserbatas burst=60 nodelay; expires -1; access_log off; alias /var/lib/paser-finance/halaman/; index index.html;
  add_header Strict-Transport-Security "max-age=31536000" always; add_header X-Content-Type-Options "nosniff" always; add_header Referrer-Policy "strict-origin-when-cross-origin" always;
  add_header Permissions-Policy "geolocation=(), camera=(self), microphone=()" always;
  add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-src 'self'; frame-ancestors 'self'" always; }
location ^~ /finance/api/ { auth_basic "Finance Paser Express"; auth_basic_user_file /var/lib/paser-finance/kunci; limit_req zone=paserbatas burst=60 nodelay; access_log off; client_max_body_size 2m; proxy_cache off; proxy_buffering off; proxy_set_header X-Pengguna $remote_user; proxy_set_header Authorization ""; proxy_pass http://unix:/run/paser-finance/api.sock:/; }
location = /pesan-masuk { limit_req zone=paserpesan burst=5 nodelay; access_log off; client_max_body_size 8k; proxy_cache off; proxy_set_header X-Pengguna ""; proxy_set_header Authorization ""; proxy_set_header Cookie ""; proxy_pass http://unix:/run/paser-finance/api.sock:/pesan; }
location = /sewa-masuk { limit_req zone=paserpesan burst=5 nodelay; access_log off; client_max_body_size 8k; proxy_cache off; proxy_set_header X-Pengguna ""; proxy_set_header Authorization ""; proxy_set_header Cookie ""; proxy_pass http://unix:/run/paser-finance/api.sock:/sewa; }
location = /jadwal-dadakan { limit_req zone=paserbatas burst=30 nodelay; access_log off; client_max_body_size 1k; proxy_cache off; proxy_set_header X-Pengguna ""; proxy_set_header Authorization ""; proxy_set_header Cookie ""; proxy_pass http://unix:/run/paser-finance/api.sock:/dadakan; }
location = /jastip-masuk { limit_req zone=paserpesan burst=5 nodelay; access_log off; client_max_body_size 1700k; proxy_cache off; proxy_set_header X-Pengguna ""; proxy_set_header Authorization ""; proxy_set_header Cookie ""; proxy_pass http://unix:/run/paser-finance/api.sock:/jastip; }
location = /kabar-hp { limit_req zone=paserbatas burst=30 nodelay; access_log off; client_max_body_size 2k; proxy_cache off; proxy_set_header X-Pengguna ""; proxy_set_header Authorization ""; proxy_set_header Cookie ""; proxy_pass http://unix:/run/paser-finance/api.sock:/kabar; }
location ^~ /foto/ { limit_req zone=paserbatas burst=60 nodelay; access_log off; client_max_body_size 1k; proxy_cache off; proxy_set_header X-Pengguna ""; proxy_set_header Authorization ""; proxy_set_header Cookie ""; proxy_pass http://unix:/run/paser-finance/api.sock:/foto/;
  add_header Strict-Transport-Security "max-age=31536000" always; add_header X-Content-Type-Options "nosniff" always; add_header Referrer-Policy "no-referrer" always; add_header X-Robots-Tag "noindex, nofollow" always;
  add_header Content-Security-Policy "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'" always; }
location = /mitra { return 301 /mitra/; }
location = /mitra/masuk { limit_req zone=pasermasuk burst=6 nodelay; access_log off; client_max_body_size 2k; proxy_cache off; proxy_set_header X-Pengguna ""; proxy_set_header Authorization ""; proxy_pass http://unix:/run/paser-finance/api.sock:/mitra/masuk; }
location ^~ /mitra/ { limit_req zone=paserbatas burst=60 nodelay; access_log off; client_max_body_size 2k; proxy_cache off; proxy_set_header X-Pengguna ""; proxy_set_header Authorization ""; proxy_pass http://unix:/run/paser-finance/api.sock:/mitra/;
  add_header Strict-Transport-Security "max-age=31536000" always; add_header X-Content-Type-Options "nosniff" always; add_header Referrer-Policy "no-referrer" always; add_header X-Robots-Tag "noindex, nofollow" always; add_header Permissions-Policy "geolocation=(), camera=(), microphone=()" always;
  add_header Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'" always; }
location = /admin { return 301 /admin/; }
location = /admin/masuk { limit_req zone=pasermasuk burst=6 nodelay; access_log off; client_max_body_size 2k; proxy_cache off; proxy_set_header X-Pengguna ""; proxy_set_header Authorization ""; proxy_pass http://unix:/run/paser-finance/api.sock:/admin/masuk; }
location ^~ /admin/ { limit_req zone=paserbatas burst=60 nodelay; access_log off; client_max_body_size 2m; proxy_cache off; proxy_set_header X-Pengguna ""; proxy_set_header Authorization ""; proxy_pass http://unix:/run/paser-finance/api.sock:/admin/;
  add_header Strict-Transport-Security "max-age=31536000" always; add_header X-Content-Type-Options "nosniff" always; add_header Referrer-Policy "no-referrer" always; add_header X-Robots-Tag "noindex, nofollow" always; add_header Permissions-Policy "geolocation=(), camera=(self), microphone=()" always;
  add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-src 'self'; frame-ancestors 'self'" always; }
location = /kurir { return 301 /kurir/; }
location = /kurir/masuk { limit_req zone=pasermasuk burst=6 nodelay; access_log off; client_max_body_size 2k; proxy_cache off; proxy_set_header X-Pengguna ""; proxy_set_header Authorization ""; proxy_pass http://unix:/run/paser-finance/api.sock:/kurir/masuk; }
location ^~ /kurir/ { limit_req zone=paserbatas burst=60 nodelay; access_log off; client_max_body_size 2m; proxy_cache off; proxy_set_header X-Pengguna ""; proxy_set_header Authorization ""; proxy_pass http://unix:/run/paser-finance/api.sock:/kurir/;
  add_header Strict-Transport-Security "max-age=31536000" always; add_header X-Content-Type-Options "nosniff" always; add_header Referrer-Policy "no-referrer" always; add_header X-Robots-Tag "noindex, nofollow" always; add_header Permissions-Policy "geolocation=(), camera=(), microphone=()" always;
  add_header Content-Security-Policy "default-src 'self'; script-src 'self'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'" always; }
location = /lepas { return 301 /lepas/; }
location = /lepas/masuk { limit_req zone=pasermasuk burst=6 nodelay; access_log off; client_max_body_size 2k; proxy_cache off; proxy_set_header X-Pengguna ""; proxy_set_header Authorization ""; proxy_pass http://unix:/run/paser-finance/api.sock:/lepas/masuk; }
location ^~ /lepas/ { limit_req zone=paserbatas burst=60 nodelay; access_log off; client_max_body_size 2m; proxy_cache off; proxy_set_header X-Pengguna ""; proxy_set_header Authorization ""; proxy_pass http://unix:/run/paser-finance/api.sock:/lepas/;
  add_header Strict-Transport-Security "max-age=31536000" always; add_header X-Content-Type-Options "nosniff" always; add_header Referrer-Policy "no-referrer" always; add_header X-Robots-Tag "noindex, nofollow" always; add_header Permissions-Policy "geolocation=(), camera=(self), microphone=()" always;
  add_header Content-Security-Policy "default-src 'self'; script-src 'self'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'" always; }
location = /akun { return 301 /akun/; }
location = /akun/masuk { limit_req zone=pasermasuk burst=6 nodelay; access_log off; client_max_body_size 2k; proxy_cache off; proxy_set_header X-Pengguna ""; proxy_set_header Authorization ""; proxy_pass http://unix:/run/paser-finance/api.sock:/akun/masuk; }
location = /akun/daftar { limit_req zone=pasermasuk burst=6 nodelay; access_log off; client_max_body_size 2k; proxy_cache off; proxy_set_header X-Pengguna ""; proxy_set_header Authorization ""; proxy_pass http://unix:/run/paser-finance/api.sock:/akun/daftar; }
location ^~ /akun/ { limit_req zone=paserbatas burst=60 nodelay; access_log off; client_max_body_size 1700k; proxy_cache off; proxy_set_header X-Pengguna ""; proxy_set_header Authorization ""; proxy_pass http://unix:/run/paser-finance/api.sock:/akun/;
  add_header Strict-Transport-Security "max-age=31536000" always; add_header X-Content-Type-Options "nosniff" always; add_header Referrer-Policy "no-referrer" always; add_header X-Robots-Tag "noindex, nofollow" always; add_header Permissions-Policy "geolocation=(), camera=(), microphone=()" always;
  add_header Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'" always; }
# PASER-FINANCE-SELESAI
X
if $N -t >/tmp/cek-nginx 2>&1; then $N -s reload 2>/dev/null; sleep 2
else cat /tmp/cek-nginx; cp /root/$D.rewrite.sebelum-finance "$R"; [ $ADA = 1 ] || rm -f "$B"; batal "Pengaturan lama dikembalikan"; fi

ok=1; kode() { curl -s -o /dev/null -w '%{http_code}' "https://$D$1"; }
a=$(kode /finance/); b=$(kode /finance/api/data); echo "tanpa kata sandi: $a dan $b (harus 401)"; [ "$a$b" = 401401 ] || ok=0
dalam=$(curl -s -o /dev/null -w '%{http_code}' --unix-socket /run/paser-finance/api.sock -H 'X-Pengguna: paser' http://x/data); echo "penyimpan data: $dalam (harus 200)"; [ "$dalam" = 200 ] || ok=0
p=$(curl -s -o /dev/null -w '%{http_code}' -X POST -d x "https://$D/pesan-masuk"); echo "pintu pesanan: $p (harus 403)"; [ "$p" = 403 ] || ok=0
p=$(curl -s -o /dev/null -w '%{http_code}' -X POST -d x "https://$D/jastip-masuk"); echo "pintu jastip: $p (harus 403)"; [ "$p" = 403 ] || ok=0
p=$(curl -s -o /dev/null -w '%{http_code}' -X POST -d x "https://$D/sewa-masuk"); q=$(kode /jadwal-dadakan); echo "pintu charter dan dadakan: $p (harus 403), jadwalnya: $q (harus 200)"; [ "$p$q" = 403200 ] || ok=0
p=$(curl -s -o /dev/null -w '%{http_code}' -X POST -d x "https://$D/kabar-hp"); echo "pintu notifikasi: $p (harus 403)"; [ "$p" = 403 ] || ok=0
p=$(kode /foto/tidak-ada); echo "pintu foto paket: $p (harus 404)"; [ "$p" = 404 ] || ok=0
m=$(kode /mitra/); n=$(kode /mitra/data); echo "halaman mitra: $m (harus 200), tanpa login: $n (harus 401)"; [ "$m$n" = 200401 ] || ok=0
m=$(kode /admin/); n=$(kode /admin/api/data); echo "halaman admin: $m (harus 200), tanpa login: $n (harus 401)"; [ "$m$n" = 200401 ] || ok=0
m=$(kode /kurir/); n=$(kode /kurir/api/data); echo "halaman kurir: $m (harus 200), tanpa login: $n (harus 401)"; [ "$m$n" = 200401 ] || ok=0
m=$(kode /lepas/); n=$(kode /lepas/api/data); echo "halaman mitra lepas: $m (harus 200), tanpa login: $n (harus 401)"; [ "$m$n" = 200401 ] || ok=0
m=$(kode /akun/); n=$(kode /akun/api/data); echo "halaman akun pelanggan: $m (harus 200), tanpa login: $n (harus 401)"; [ "$m$n" = 200401 ] || ok=0
q=$(curl -s -m 10 -o /dev/null -w '%{http_code}' https://web.push.apple.com/); [ "$q" != 000 ] && echo "jalur notifikasi HP: terbuka" || echo "jalur notifikasi HP: TERTUTUP, pesanan tetap masuk tapi HP tidak berbunyi"
if [ -n "$SANDI" ]; then
  c=$(printf 'user = "paser:%s"\n' "$SANDI" | curl -s -K - -o /dev/null -w '%{http_code}' "https://$D/finance/api/data"); echo "dengan kata sandi: $c (harus 200)"; [ "$c" = 200 ] || ok=0
fi
[ $ok = 1 ] && echo "FINANCE SIAP" || echo "FINANCE BELUM BERES"
if [ -n "$SANDI" ]; then echo; echo "SIMPAN INI, JANGAN DIFOTO:"; echo "  alamat   : https://$D/finance/"; echo "  nama     : paser"; echo "  kata sandi: $SANDI"; fi
