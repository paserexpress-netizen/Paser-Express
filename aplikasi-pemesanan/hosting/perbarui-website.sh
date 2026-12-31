(
D=paserexpress.web.id; W=/www/wwwroot/$D; L=/root/situs-lama; T=/root/situs-baru
Z=$(ls -t $W/paser-express*.zip /www/wwwroot/paser-express*.zip 2>/dev/null | head -1)
[ -n "$Z" ] || { echo "ZIP BELUM KETEMU, unggah dulu ke folder $D"; exit; }
rm -rf $T; mkdir -p $T
python3 -m zipfile -e "$Z" $T
[ -s $T/index.html ] && [ -s $T/pesan/index.html ] || { echo "ZIP INI BUKAN VERSI BARU, tidak ada yang diubah"; exit; }
C=$L-$(date +%Y%m%d-%H%M%S); mkdir -p $C
isi="index.html 404.html _headers robots.txt bagikan.jpg manifest.webmanifest aset huruf ikon pesan statistik jejak.txt"
pindah() { for f in $isi; do [ -e $1/$f ] && mv $1/$f $2/; done; for f in $1/app.*.js $1/website.*.js; do [ -e $f ] && mv $f $2/; done; }
pindah $W $C
cp -r $T/. $W/; rm -rf $W/_server
chown -R www:www $W 2>/dev/null
find $W -type d -exec chmod 755 {} + 2>/dev/null
find $W -type f -exec chmod 644 {} + 2>/dev/null
kode() { curl -s -o /dev/null -w '%{http_code}' https://$D$1; }
a=$(kode /); b=$(kode /pesan/)
clear
if [ "$a" = 200 ] && [ "$b" = 200 ] && curl -s https://$D/ | grep -q 'website\.'; then
mv "$Z" $C/; echo "website: $a"; echo "pemesanan: $b"; echo "berkas rahasia: $(kode /_headers)"; echo "BERES"
[ -f $T/_server/pasang.sh ] && bash $T/_server/pasang.sh
else
mkdir -p $T/gagal; pindah $W $T/gagal; pindah $C $W; echo "GAGAL ($a $b), VERSI LAMA SUDAH DIKEMBALIKAN"
fi
)
