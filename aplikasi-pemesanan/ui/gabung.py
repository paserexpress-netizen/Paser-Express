"""gabung.py <canvas.json dari kanvas> : menambah baris "satu aplikasi" di atas baris yang sudah ada, bagian lain tidak disentuh"""
import json,sys
for f,j,l in [('FinanceCatat','Finance, catat','catat'),('FinanceLaporan','Finance, laporan','laporan'),('FinanceAtur','Finance, atur','atur')]:
    open(f'project/{f}.dc.html','w').write(f'''<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>{j}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<style>
body{{margin:0}}
</style>
</helmet>
<div style="width: 390px; height: 844px; overflow: hidden"><dc-import name="Keuangan" layar="{l}" hint-size="390px,844px"></dc-import></div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":390,"height":844}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
''')
c=json.load(open(sys.argv[1]));P=c  # papan tanpa 'page' ada di halaman pertama
y=-1264;x=0
for f,j,w,m in [('Satu','Paser Express, satu aplikasi',390,1),('Website','Website',1280,1),('Keuangan','Finance, ringkas',390,1),('FinanceCatat','Finance, catat',390,0),('FinanceLaporan','Finance, laporan',390,0),('FinanceAtur','Finance, atur',390,0)]:
    b={'x':x,'y':y,'w':w,'h':844,'title':j}
    if m: b.update(is_interactive=True,expand='fill')
    P['boards'][f+'.dc.html']=b;x+=w+80
    if f+'.dc.html' not in P['order']: P['order'].append(f+'.dc.html')
P['notes']['satu']={'x':0,'y':y-300,'text':'Website, pemesanan, dan finance dalam satu aplikasi','kind':'title1','maxW':x-80}
c['launch']={'view':'focused','file':'Satu.dc.html'}
json.dump(c,open('project/canvas.json','w'),ensure_ascii=False,indent=1);print(json.dumps(c)[:1500])
