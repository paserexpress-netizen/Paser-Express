#!/bin/sh
# Sekali saja setelah repo diambil: siapkan pratinjau lokal dan studio 3D.
# React diambil dari npm; three.js dan huruf timbul dipinjam dari folder video yang sudah ada.
set -e
cd "$(dirname "$0")"
T=$(mktemp -d)
(cd "$T" && npm pack --silent react@18.3.1 react-dom@18.3.1 >/dev/null && for f in *.tgz; do mkdir "${f%.tgz}" && tar xzf "$f" -C "${f%.tgz}"; done)
cp "$T"/react-18.3.1/package/umd/react.development.js ui/lokal/react.js
cp "$T"/react-dom-18.3.1/package/umd/react-dom.development.js ui/lokal/react-dom.js
rm -r "$T"
ln -sfn ../aset ui/lokal/aset
ln -sfn ../../studio/huruf ui/lokal/huruf
cp ../video-tebak-kota/three.min.js ../video-tebak-kota/huruf3.js studio/
mkdir -p ui/potret studio/hasil
(cd ui && python3 susun.py lokal)
(cd studio && python3 rakit.py)
echo "siap"
