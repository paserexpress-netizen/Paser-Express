"""jejer.py out.png lebar berkas... : menjejerkan foto layar"""
import sys
from PIL import Image
o,w=sys.argv[1],int(sys.argv[2]);L=[Image.open(f).convert('RGB') for f in sys.argv[3:]];L=[i.resize((w,int(i.height*w/i.width)),Image.LANCZOS) for i in L]
W=Image.new('RGB',(sum(i.width+14 for i in L)+14,max(i.height for i in L)+28),'#8894A8');x=14
for i in L: W.paste(i,(x,14));x+=i.width+14
W.save(o)
