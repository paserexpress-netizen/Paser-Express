#!/bin/bash
# memecah klip speedboat jadi gambar per frame (dipakai scene.html saat adegan laut)
cd "$(dirname "$0")"; mkdir -p assets/laut; ffmpeg -y -v error -i assets/klip-speedboat-higgsfield.mp4 -vf "scale=1080:1920:flags=lanczos,unsharp=5:5:0.45:3:3:0" -q:v 2 -start_number 0 assets/laut/%03d.jpg; ls assets/laut | wc -l
