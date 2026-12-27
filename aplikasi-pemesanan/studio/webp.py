import os,sys,glob
from concurrent.futures import ProcessPoolExecutor as P
from PIL import Image
H='hasil/';O='../ui/aset/'
K=['grogot','penajam','balikpapan','samarinda','batukajang','banjarmasin']
def simpan(im,n,q,**k):
    im.save(O+n+'.webp',quality=q,method=6,alpha_quality=88,**k);return n,os.path.getsize(O+n+'.webp')
def kerja(a):
    j,n=a
    if j=='kota': return simpan(Image.open(H+n+'.png'),n,84)
    if j=='putar':
        s=Image.new('RGBA',(440*6,440*3))
        for i in range(17): s.paste(Image.open(H+'putar-%s-%02d.png'%(n,i)),((i%6)*440,(i//6)*440))
        return simpan(s,'putar-'+n,70)
    im=Image.open(H+n+'.png')
    if n=='peta': return simpan(im.convert('RGB'),n,78)
    if n.startswith('via-') or n in('koper','ransel','kardus','rumah','gedung','mes','pesawat','pelabuhan','pin','tiket-emas','serong','berangkat','samping'):
        # buang tepi kosong, sisakan 6 px
        b=im.getchannel('A').point(lambda v:255 if v>6 else 0).getbbox();im=im.crop((max(0,b[0]-6),max(0,b[1]-6),min(im.width,b[2]+6),min(im.height,b[3]+6)))
    r=simpan(im,n,84);return r[0]+' %dx%d'%im.size,r[1]
L=[('kota','kota-'+k) for k in K]+[('putar',k) for k in K]+[('lain',os.path.basename(f)[:-4]) for f in sorted(glob.glob(H+'*.png')) if not os.path.basename(f).startswith(('kota-','putar-'))]
with P(4) as p: R=list(p.map(kerja,L))
for n,b in R: print('%-26s %4d KB'%(n,b/1024))
print('total %.2f MB'%(sum(b for _,b in R)/1048576))
