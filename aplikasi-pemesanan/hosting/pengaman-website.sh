(
D=paserexpress.web.id; V=/www/server/panel/vhost
C=$V/nginx/$D.conf; R=$V/rewrite/$D.conf; N=/www/server/nginx/sbin/nginx
cp "$C" /root/$D.conf.lama; touch "$R"; cp "$R" /root/$D.rewrite.lama
if ! grep -q ssl_certificate "$C"; then
  F=$(find $V -name fullchain.pem | while read -r f; do
    k=$(dirname "$f")/privkey.pem; [ -s "$k" ] || continue
    a=$(openssl x509 -in "$f" -noout -text 2>/dev/null)
    echo "$a" | grep -q "Issuer:.*Let's Encrypt" && echo "$a" | grep -q "DNS:$D" && echo "$a" | grep -q "DNS:www.$D" || continue
    [ "$(openssl x509 -in "$f" -noout -pubkey)" = "$(openssl pkey -in "$k" -pubout)" ] && echo "$f"
  done | xargs -r ls -t | head -1)
  [ -n "$F" ] || { echo "SERTIFIKAT TIDAK KETEMU"; find $V -name '*.pem'; tail -5 /www/server/panel/logs/letsencrypt.log; exit; }
  mkdir -p $V/cert/$D
  [ "$F" = $V/cert/$D/fullchain.pem ] || { cp "$F" $V/cert/$D/fullchain.pem; cp "$(dirname "$F")/privkey.pem" $V/cert/$D/privkey.pem; }
  chmod 600 $V/cert/$D/*
  sed -i "s|#error_page 404/404.html;|&\n    ssl_certificate    $V/cert/$D/fullchain.pem;\n    ssl_certificate_key    $V/cert/$D/privkey.pem;\n    ssl_protocols TLSv1.2 TLSv1.3;\n    ssl_ciphers EECDH+CHACHA20:EECDH+AES128:EECDH+AES256:!MD5;\n    ssl_prefer_server_ciphers on;\n    ssl_session_cache shared:SSL:10m;\n    ssl_session_timeout 10m;\n    add_header Strict-Transport-Security \"max-age=31536000\";\n    error_page 497  https://\$host\$request_uri;|" "$C"
  grep -q 'listen 443' "$C" || sed -i '0,/listen 80;/s//listen 80;\n    listen 443 ssl http2;/' "$C"
fi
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
