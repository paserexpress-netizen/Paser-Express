"""susun.py lokal|terbit : isi token @@aset@@ lalu tulis semua berkas sumber/*.dc.html ke lokal/ atau project/."""
import re,sys,json,os,glob
m=sys.argv[1];D=os.path.dirname(os.path.abspath(__file__));o=D+('/lokal/' if m=='lokal' else '/project/')
url=json.load(open(D+'/blob.json')) if m!='lokal' else None
suara=open(D+'/sumber/suara.js').read().split('const SUARA = ')[1].rstrip().rstrip(';')
game=open(D+'/sumber/game.js').read().split('const GAME = ')[1].rstrip().rstrip(';')
ada={f[:-5] for f in os.listdir(D+'/aset')};semua=set()
for f in sorted(glob.glob(D+'/sumber/*.dc.html')):
    s=open(f).read();pakai=set(re.findall(r'@@([\w-]+)@@',s));semua|=pakai
    if pakai-ada: sys.exit('aset tidak ada: %s'%(pakai-ada))
    s=re.sub(r'@@([\w-]+)@@',lambda a:'aset/%s.webp'%a[1] if m=='lokal' else url[a[1]],s)
    s=s.replace('/*@SUARA@*/null',suara).replace('/*@GAME@*/null',game)
    open(o+os.path.basename(f),'w').write(s);print(m,os.path.basename(f),len(s),'huruf; aset',len(pakai))
print('belum dipakai',sorted(ada-semua))
