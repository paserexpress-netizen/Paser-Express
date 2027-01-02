import sys
from PIL import Image
# python3 lembar.py keluaran.png kolom ukuran nama:warna ...
out,kol,uk=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);L=sys.argv[4:]
rows=(len(L)+kol-1)//kol;S=Image.new('RGB',(kol*uk,rows*uk),'#fff')
for i,a in enumerate(L):
    n,w=a.split(':');im=Image.open(n).convert('RGBA');im.thumbnail((uk,uk),Image.LANCZOS);bg=Image.new('RGBA',(uk,uk),w);bg.alpha_composite(im,((uk-im.width)//2,(uk-im.height)//2));S.paste(bg.convert('RGB'),((i%kol)*uk,(i//kol)*uk))
S.save(out)
