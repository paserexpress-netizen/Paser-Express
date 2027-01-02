"""galeri.py : menulis layar-layar tipis (dc-import dari Main) dan susunan kanvasnya"""
import json,os
FONT='<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:wght@600;700;800;900&amp;display=swap">'
def layar(berkas,judul,**p):
    a=' '.join(f'{k}="{v}"' for k,v in p.items())
    open(f'project/{berkas}.dc.html','w').write(f'''<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>{judul}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
{FONT}
<style>
body{{margin:0}}
</style>
</helmet>
<div style="width: 390px; height: 844px; overflow: hidden; font-family: Montserrat, system-ui, sans-serif; color: #0B2A5B"><dc-import name="Main" {a} hint-size="390px,844px"></dc-import></div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":390,"height":844}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
''');return berkas+'.dc.html',judul
A=[layar('Kota','Pilih kota tujuan',layar='kota'),layar('Jadwal','1 Pilih jam',layar='jadwal'),layar('Kursi','2 Pilih kursi',layar='kursi'),layar('Jemput','3 Titik jemput dan antar',layar='jemput'),layar('Data','4 Data penumpang',layar='data'),layar('Bayar','5 Cek dan bayar',layar='bayar'),layar('Berhasil','Pesanan masuk',layar='berhasil'),layar('Tiket','Tiket dan promo Januari',layar='tiket'),layar('Perjalanan','Pantau perjalanan',layar='perjalanan')]
B=[layar('Samarinda','Tujuan Samarinda',layar='beranda',tujuan='samarinda'),layar('Penajam','Tujuan Penajam',layar='beranda',tujuan='penajam'),layar('Banjarmasin','Tujuan Banjarmasin',layar='beranda',tujuan='banjarmasin'),layar('Grogot','Tujuan Tanah Grogot',layar='beranda',asal='balikpapan',tujuan='grogot'),layar('Batukajang','Tujuan Batu Kajang',layar='beranda',asal='balikpapan',tujuan='batukajang')]
c=json.load(open('project/canvas.json'));m=c['boards']['Main.dc.html'];c['boards']={'Main.dc.html':m};L=470;y2=844+120+300
for i,(f,j) in enumerate(A): c['boards'][f]={"x":L*(i+1),"y":0,"w":390,"h":844,"title":j}
for i,(f,j) in enumerate(B): c['boards'][f]={"x":L*i,"y":y2,"w":390,"h":844,"title":j}
c['order']=list(c['boards']);w=L*9+390
c['notes']={"alur":{"x":0,"y":-300,"text":"Pesan kursi, dari pilih kota sampai pantau perjalanan","kind":"title1","maxW":w},"kota":{"x":0,"y":y2-300,"text":"Tiap tujuan punya warna dan miniaturnya sendiri","kind":"title1","maxW":L*4+390}}
json.dump(c,open('project/canvas.json','w'),ensure_ascii=False,indent=1);print(len(c['order']),'layar;',list(c['boards'])[:4])
