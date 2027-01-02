#!/bin/bash
# Akun login di /finance/ dan /statistik/.
# Pakai: akun.sh finance budi         membuat akun atau mengganti sandinya
#        akun.sh finance budi hapus   menghapus akun
#        akun.sh finance              melihat daftar akun
case $1 in finance|statistik) K=/var/lib/paser-$1/kunci;; *) echo "Pakai: akun.sh finance NAMA   atau   akun.sh statistik NAMA"; exit 1;; esac
[ -f "$K" ] || { echo "Halaman $1 belum terpasang"; exit 1; }
N=$(printf '%s' "$2" | tr 'A-Z' 'a-z')
[ -n "$N" ] || { echo "Akun $1:"; cut -d: -f1 "$K"; exit; }
printf '%s' "$N" | grep -qE '^[a-z0-9]{2,20}$' || { echo "Nama akun hanya huruf dan angka, tanpa spasi"; exit 1; }
simpan() { printf '%s\n' "$1" | grep . > "$K.baru"; cat "$K.baru" > "$K"; rm -f "$K.baru"; }
LAIN=$(grep -v "^$N:" "$K")
if [ "$3" = hapus ]; then
  grep -q "^$N:" "$K" || { echo "Akun $N memang tidak ada"; exit 1; }
  [ -n "$LAIN" ] || { echo "Ini akun terakhir, tidak dihapus"; exit 1; }
  simpan "$LAIN"; echo "AKUN $N DIHAPUS dari $1"; exit
fi
while :; do
  printf 'Ketik sandi untuk %s, minimal 12 huruf (tidak terlihat): ' "$N"; read -rs A || exit 1; echo
  [ ${#A} -ge 12 ] || { echo "Kurang panjang, coba lagi"; continue; }
  printf 'Ketik sekali lagi: '; read -rs B || exit 1; echo
  [ "$A" = "$B" ] && break; echo "Tidak sama, coba lagi"
done
H=$(printf '%s' "$A" | openssl passwd -apr1 -stdin); [ -n "$H" ] || { echo "GAGAL, sandi tidak berubah"; exit 1; }
simpan "$LAIN
$N:$H"; echo "AKUN $N DI $1 SIAP DIPAKAI"
