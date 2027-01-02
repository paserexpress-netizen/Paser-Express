/* == alas miniatur: cakram putih berbibir emas, sama untuk semua kota ==================== */
function alas(g,h,r=2.75,air){mesh(tabung(r+.2,r+.27,.36,128),bhn('#FFFFFF',{roughness:.5,envMapIntensity:.35}),g,0,-.19,0);mesh(tabung(r+.22,r+.22,.075,128),B.emas,g,0,-.0,0);mesh(tabung(r,r+.05,.2,128),air?cAir:MC(h,{roughness:.9,envMapIntensity:.2}),g,0,.1,0);}
