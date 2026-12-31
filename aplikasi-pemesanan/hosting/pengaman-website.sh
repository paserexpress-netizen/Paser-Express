(
D=paserexpress.web.id; V=/www/server/panel/vhost
C=$V/nginx/$D.conf; R=$V/rewrite/$D.conf; N=/www/server/nginx/sbin/nginx
grep -q ssl_certificate "$C" || { echo "SSL BELUM TERPASANG"; exit; }
cp "$C" /root/$D.conf.lama; touch "$R"; cp "$R" /root/$D.rewrite.lama
grep -q HTTP_TO_HTTPS_START "$C" || sed -i 's|#error_page 404/404.html;|&\n    #HTTP_TO_HTTPS_START\n    if ($server_port !~ 443){\n        rewrite ^(/.*)$ https://$host$1 permanent;\n    }\n    #HTTP_TO_HTTPS_END|' "$C"
sed -i 's/ TLSv1\.1 / /' "$C"
grep -q PASER-PENGAMAN "$R" || cat >> "$R" <<'X'
# PASER-PENGAMAN
server_tokens off;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "geolocation=(self), camera=(), microphone=()" always;
add_header Content-Security-Policy "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'" always;
location = /_headers { return 404; }
X
if $N -t >/tmp/cek-nginx 2>&1; then $N -s reload; sleep 2; else cat /tmp/cek-nginx; cp /root/$D.conf.lama "$C"; cp /root/$D.rewrite.lama "$R"; echo "GAGAL, SUDAH DIKEMBALIKAN"; exit; fi
for h in $D www.$D; do echo "$h gembok: $(curl -s -o /dev/null -w '%{http_code}' https://$h/)  http: $(curl -s -o /dev/null -w '%{http_code}' http://$h/)"; done
echo "pengaman: $(curl -sI https://$D/ | grep -ciE '^(strict-transport|x-content-type|referrer-policy|permissions-policy|content-security)') dari 5"
echo "berkas rahasia: $(curl -s -o /dev/null -w '%{http_code}' https://$D/_headers)"
)
