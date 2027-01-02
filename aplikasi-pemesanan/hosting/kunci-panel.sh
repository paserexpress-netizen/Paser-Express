(
P=/www/server/panel; IP=43.156.16.191
acak() { tr -dc "$1" </dev/urandom | head -c "$2"; }
PW=$(acak 'A-Za-z0-9' 20); US=pe$(acak 'a-z0-9' 8); MASUK=/$(acak 'a-z0-9' 16)
cd $P || exit
mkdir -p ssl
openssl req -x509 -newkey rsa:2048 -nodes -days 825 -keyout ssl/privateKey.pem -out ssl/certificate.pem -subj "/CN=$IP" -addext "subjectAltName=IP:$IP" 2>/dev/null
chmod 600 ssl/privateKey.pem
echo True > data/ssl.pl
echo "$MASUK" > data/admin_path.pl
echo "$US" | bt 6 >/dev/null
$P/pyenv/bin/python3 tools.py panel "$PW" >/dev/null </dev/null
chattr -i default.pl 2>/dev/null; echo "$PW" > default.pl; chmod 600 default.pl
bt restart >/dev/null 2>&1 </dev/null; sleep 6
clear
echo "Alamat  : https://$IP:$(cat data/port.pl)$MASUK"
echo "Username: $(bt default </dev/null | sed -n 's/^username: //p')"
echo "Password: $PW"
echo "HTTPS   : $(curl -sk -o /dev/null -w '%{http_code}' https://127.0.0.1:$(cat data/port.pl)$MASUK)"
)
