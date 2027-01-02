# Today Departure — footage asli + lapisan grafis
Footage HP (9:16, 31 dtk) unit Paser Express disiapkan, ditambah lapisan grafis transparan dari scene.html:
papan departure (split-flap, status PERSIAPAN → BOARDING → ON TIME ✓), kartu Pre-Departure Check (kabin, unit, air mineral, sopir),
sorotan kuning tiap item, tagline SIMPLE · ON TIME · PROFESSIONAL, tombol WhatsApp, dan kartu penutup navy.
VO: Selma (announcer). Musik asli footage diturunkan ke 32%.
Proses: ekspor.js mengekspor frame PNG ber-alpha dari index.html → ffmpeg overlay di atas footage (fc.txt = mix audio).
