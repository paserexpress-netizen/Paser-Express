"""alat kecil: tiap potongan lama harus muncul tepat n kali"""
import sys
P='sumber/Main.dc.html'
class G:
    def __init__(s): s.t=open(P).read(); s.ok=True
    def __call__(s,a,b,n=1):
        c=s.t.count(a)
        if c!=n: print('!! muncul',c,'kali, diharap',n,':',a[:110].replace('\n','⏎')); s.ok=False; return
        s.t=s.t.replace(a,b)
    def simpan(s):
        if not s.ok: sys.exit('TIDAK disimpan')
        open(P,'w').write(s.t); print('disimpan',len(s.t))
