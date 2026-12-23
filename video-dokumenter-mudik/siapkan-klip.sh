#!/bin/bash
# memecah klip Innova jadi gambar per frame 30 fps (dipakai scene.html di detik 10,9–13,9)
cd "$(dirname "$0")"; mkdir -p assets/innova; ffmpeg -y -v error -i assets/klip-innova-higgsfield.mp4 -an -vf "minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:vsbmc=1,scale=1080:1920:flags=lanczos,unsharp=5:5:0.45:3:3:0" -q:v 2 -start_number 0 assets/innova/%03d.jpg; ls assets/innova | wc -l
