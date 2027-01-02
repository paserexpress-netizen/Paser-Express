import glob
k=''.join('\n/* ---- '+f.split('/')[-1]+' ---- */\n'+open(f).read() for f in sorted(glob.glob('kode/*.js')) if '09-render' not in f)
ut="""
async function mulai(){await Promise.all(['500','700','800','900'].map(w=>document.fonts.load(w+' 40px Montserrat','ABC')));}
"""
open('studio.html','w').write("""<!doctype html><meta charset="utf-8"><title>studio</title><style>
"""+''.join("@font-face{font-family:Montserrat;font-weight:%s;src:url(huruf/montserrat-latin-%s-normal.woff2)}"%(w,w) for w in (500,600,700,800,900))+"""
body{margin:0;background:#88a}canvas{display:block}</style><script src="three.min.js"></script><script src="huruf3.js"></script><body><script>
(async()=>{await Promise.all(['500','700','800','900'].map(w=>document.fonts.load(w+' 40px Montserrat','ABC')));const s=document.createElement('script');s.src='studio.js';s.onerror=()=>window.__errs=['muat gagal'];document.body.appendChild(s);})();</script>""")
open('studio.js','w').write(k+"\nwindow.SIAP3=true;\n")
print(len(k))
