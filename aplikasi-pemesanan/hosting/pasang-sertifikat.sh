(
D=paserexpress.web.id; V=/www/server/panel/vhost; S=$V/cert/$D
C=$V/nginx/$D.conf; R=$V/rewrite/$D.conf; N=/www/server/nginx/sbin/nginx
[ -s $S/fullchain.pem ] && [ -s $S/privkey.pem ] || { echo "SERTIFIKAT TIDAK KETEMU"; exit; }
cp $C /root/$D.conf.lama; cp $R /root/$D.rewrite.lama
cat > /tmp/ssl.txt <<X
    #HTTP_TO_HTTPS_START
    if (\$server_port !~ 443){
        rewrite ^(/.*)\$ https://\$host\$1 permanent;
    }
    #HTTP_TO_HTTPS_END
    ssl_certificate    $S/fullchain.pem;
    ssl_certificate_key    $S/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers EECDH+CHACHA20:EECDH+AES128:EECDH+AES256;
    ssl_prefer_server_ciphers on;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 10m;
    add_header Strict-Transport-Security "max-age=31536000";
    error_page 497  https://\$host\$request_uri;
X
grep -q ssl_certificate $C || sed -i '/#error_page 404\/404.html;/r /tmp/ssl.txt' $C
grep -q 'listen 443' $C || sed -i '0,/listen 80;/s//listen 80;\n    listen 443 ssl http2;/' $C
grep -q PASER-PENGAMAN $R || cat >> $R <<'X'
# PASER-PENGAMAN
server_tokens off;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "geolocation=(self), camera=(), microphone=()" always;
add_header Content-Security-Policy "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'" always;
location = /_headers { return 404; }
X
clear
if $N -t >/tmp/cek-nginx 2>&1; then $N -s reload; sleep 2; else cat /tmp/cek-nginx; cp /root/$D.conf.lama $C; cp /root/$D.rewrite.lama $R; echo "GAGAL, SUDAH DIKEMBALIKAN"; exit; fi
for h in $D www.$D; do echo "$h gembok: $(curl -s -o /dev/null -w '%{http_code}' https://$h/)  http: $(curl -s -o /dev/null -w '%{http_code}' http://$h/)"; done
echo "pengaman: $(curl -sI https://$D/ | grep -ciE '^(strict-transport|x-content-type|referrer-policy|permissions-policy|content-security)') dari 5"
echo "berkas rahasia: $(curl -s -o /dev/null -w '%{http_code}' https://$D/_headers)"
)
