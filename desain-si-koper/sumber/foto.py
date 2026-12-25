"""foto.py <porta> <nomor...>"""
import sys,time
S='/tmp/claude-0/-home-user-Paser-Express/872015b4-37a6-5547-974b-6e763e38d156/scratchpad';sys.path.insert(0,S)
from hal3d import muat
mf=muat(open(S+'/mfpath').read().strip(),int(sys.argv[1]));t0=time.time();h=mf.Halaman(S+'/koper/p/index.html','')
try:
    for n in sys.argv[2:]:
        h.ke(int(n)+.02);open(f'{S}/koper/f/{n}.jpg','wb').write(h.foto(95));print(n,'%.0fs'%(time.time()-t0),flush=True)
    print(h.errors()[:4])
finally:h.tutup()
