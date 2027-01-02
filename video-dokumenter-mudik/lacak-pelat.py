"""melacak pelat biru polos di klip Innova -> pelat.js (4 sudut per frame, dihaluskan)"""
import glob,json,os
import numpy as np
from PIL import Image
os.chdir(os.path.dirname(os.path.abspath(__file__)));R=[]
px,py=840,1778
for f in sorted(glob.glob('assets/innova/*.jpg')):
    a=np.asarray(Image.open(f).convert('RGB')).astype(int);x0,x1,y0,y1=px-190,min(1080,px+190),py-90,min(1920,py+90);c=a[y0:y1,x0:x1]
    m=(c[...,2]-c[...,0]>26)&(c[...,2]<125)&(c[...,0]<48)&(c[...,2]-c[...,1]>14)
    # hanya bagian yang padat
    k=np.cumsum(np.cumsum(np.pad(m.astype(int),((1,0),(1,0))),0),1);n=9;H,W=m.shape;d=np.zeros_like(m)
    s=k[n:,n:]-k[:-n,n:]-k[n:,:-n]+k[:-n,:-n];d[n//2:n//2+s.shape[0],n//2:n//2+s.shape[1]]=s>n*n*.8
    ys,xs=np.nonzero(d);xa,xb=np.percentile(xs,[1,99]);g=lambda lo,hi:(lambda q:(np.percentile(q,2),np.percentile(q,98)))(ys[(xs>=lo)&(xs<=hi)])
    w=xb-xa;L=g(xa,xa+w*.15);Q=g(xb-w*.15,xb);R.append([x0+xa-3,y0+L[0]-3,x0+xb+3,y0+Q[0]-3,x0+xb+3,y0+Q[1]+3,x0+xa-3,y0+L[1]+3]);px=int(x0+(xa+xb)/2);py=int(y0+(L[0]+Q[1])/2)
R=np.array(R);n=len(R);t=np.arange(n)
R=np.stack([np.polyval(np.polyfit(t,R[:,i],7),t) for i in range(8)],1)
open('pelat.js','w').write('window.PELAT='+json.dumps(R.round(1).tolist())+';\n');print(n,R[0].round(),R[n//2].round(),R[-1].round())
