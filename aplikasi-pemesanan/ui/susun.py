"""susun.py lokal|terbit : isi token @@aset@@ lalu tulis berkas project/."""
import re,sys,json,os
m=sys.argv[1];D=os.path.dirname(os.path.abspath(__file__));o=D+('/lokal/' if m=='lokal' else '/project/')
url=json.load(open(D+'/blob.json')) if m!='lokal' else None
s=open(D+'/sumber/Main.dc.html').read();pakai=set(re.findall(r'@@([\w-]+)@@',s));ada={f[:-5] for f in os.listdir(D+'/aset')}
if pakai-ada: sys.exit('aset tidak ada: %s'%(pakai-ada))
s=re.sub(r'@@([\w-]+)@@',lambda a:'aset/%s.webp'%a[1] if m=='lokal' else url[a[1]],s)
open(o+'Main.dc.html','w').write(s);print(m,len(s),'huruf; aset dipakai',len(pakai),'; belum dipakai',sorted(ada-pakai))
