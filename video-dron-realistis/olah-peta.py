"""Olah data OpenStreetMap -> kota.js (bangunan, jalan, air, lampu, pohon). Data (c) kontributor OpenStreetMap, ODbL."""
import sys,json,math,random,io,base64,xml.etree.ElementTree as E,numpy as np
from shapely.geometry import Polygon,LineString,Point,box,MultiPolygon
from shapely.ops import unary_union,polygonize,linemerge
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter
O=sys.argv[1]+'/';random.seed(7)
KOTA={'A':dict(f=['grogot.osm','r-kendilo.osm'],o=(-1.9103,116.199),R=2300,air=['r-kendilo.osm']),
'B':dict(f=['balang.osm'],o=(-1.11071,116.72985),R=2120,pantai=1),
'C':dict(f=['k/bpp-kemala.osm','k/bpp-timur.osm','k/bpp-utara.osm','k/bpp-semayang.osm'],o=(-1.2790,116.8223),R=2300,pantai=1),
'D':dict(f=['k/smd-islamic.osm','k/smd-jembatan.osm','k/smd-teras.osm','k/smd-timur.osm','k/smd-barat.osm','r-mahakam.osm','r-islamic.osm'],o=(-.5025,117.12),R=2700,air=['r-mahakam.osm'])}
LB={'motorway':10.5,'trunk':14,'primary':12,'secondary':10,'tertiary':8,'unclassified':6,'residential':5.5,'living_street':5,'service':4,'trunk_link':8,'primary_link':8,'secondary_link':7,'motorway_link':9}
OUT={}
for K,q in KOTA.items():
    la0,lo0=q['o'];R=q['R'];mx=111320*math.cos(math.radians(la0));my=110574
    N={};WY={};RL={};area=[]
    for f in q['f']:
        r=E.parse(O+f).getroot();b=r.find('bounds')
        if b is not None and f in('grogot.osm','balang.osm') or f.startswith('k/'):area.append([float(b.get(k)) for k in('minlon','minlat','maxlon','maxlat')])
        for e in r:
            if e.tag=='node':N[e.get('id')]=((float(e.get('lon'))-lo0)*mx,-(float(e.get('lat'))-la0)*my)
            elif e.tag in('way','relation'):
                t={x.get('k'):x.get('v') for x in e.findall('tag')}
                (WY if e.tag=='way' else RL)[e.get('id')]=(t,[x.get('ref') for x in e.findall('nd')] if e.tag=='way' else [(m.get('type'),m.get('ref'),m.get('role')) for m in e.findall('member')])
    pt=lambda w:[N[i] for i in WY[w][1] if i in N];BX=box(-R,-R,R,R)
    # --- air
    air=[]
    for rid,(t,m) in RL.items():
        if t.get('natural')=='water' and all(x[1] in WY for x in m if x[0]=='way'):
            for role,s in(('outer',1),('inner',-1)):
                L=[LineString(pt(x[1])) for x in m if x[0]=='way' and (x[2] or 'outer')==role and len(pt(x[1]))>1]
                if not L:continue
                G=unary_union(list(polygonize(unary_union(L))))
                if s>0:luar=G
                else:luar=luar.difference(G)
            air.append(luar.buffer(0));print(K,'relasi air',rid,round(luar.area))
    for w,(t,_) in WY.items():
        if t.get('natural')=='water' and WY[w][1][0]==WY[w][1][-1] and len(pt(w))>3:air.append(Polygon(pt(w)).buffer(0))
    if q.get('pantai'):
        CL=[pt(w) for w,(t,_) in WY.items() if t.get('natural')=='coastline'];CL=[LineString(c) for c in CL if len(c)>1]
        fc=list(polygonize(unary_union(CL+[BX.exterior])))
        # laut di kanan arah garis (OSM: darat di kiri); y dibalik jadi tanda ikut dibalik
        for p in fc:
            s=0
            for l in CL:
                for a,b in zip(l.coords,l.coords[1:]):
                    d=math.hypot(b[0]-a[0],b[1]-a[1])
                    if d<1e-6:continue
                    m=((a[0]+b[0])/2,(a[1]+b[1])/2);n=(-(b[1]-a[1])/d,(b[0]-a[0])/d)   # kanan di sumbu (x timur, z selatan)
                    if p.contains(Point(m[0]+n[0]*.5,m[1]+n[1]*.5)):s+=d
                    elif p.contains(Point(m[0]-n[0]*.5,m[1]-n[1]*.5)):s-=d
            if s>0:air.append(p)
            print(K,'muka pantai',round(p.area),round(s)) if p.area>5e4 else 0
    AIR=unary_union(air).intersection(BX).buffer(0)
    # --- bangunan
    B=[];poly=[]
    for w,(t,ns) in WY.items():
        if 'building' not in t or len(ns)<4:continue
        p=Polygon(pt(w)).buffer(0) if len(pt(w))>3 else None
        if p is None or p.is_empty or p.area<14 or p.area>30000 or not BX.contains(p.centroid):continue
        if p.geom_type!='Polygon':continue
        p=p.simplify(.4);a=p.area;ty=t['building']
        try:h=float(t['height'].split()[0])
        except:
            try:h=3.4*float(t['building:levels'])+1
            except:
                rr=random.Random(w).random();h=3.4+rr*1.6 if a<90 else 4+rr*3.6 if a<260 else 5.5+rr*6 if a<900 else 7+rr*9
        h=min(h,95);poly.append(p);B.append((w,round(h,1),p,ty,t.get('name','')))
    # --- jalan
    J=[];lam=[]
    for w,(t,ns) in WY.items():
        c=t.get('highway')
        if c not in LB:continue
        p=pt(w)
        if len(p)<2:continue
        l=LineString(p)
        if not l.intersects(BX):continue
        jemb=1 if t.get('bridge') and t.get('bridge')!='no' else 0;J.append((w,c,jemb,l.simplify(.3),t.get('name','')))
        st=35 if LB[c]>=8 else 55
        if c=='service' or jemb:continue
        n=0;d=st/2
        while d<l.length:
            a=l.interpolate(d);b=l.interpolate(min(d+1,l.length));dx,dz=b.x-a.x,b.y-a.y;k=math.hypot(dx,dz) or 1;s=1 if n%2 else -1;o=LB[c]/2+.8
            if BX.contains(a):lam.append((a.x-dz/k*s*o,a.y+dx/k*s*o,1 if LB[c]>=8 else 0,math.atan2(dx*s,dz*s)))
            d+=st;n+=1
    # --- gambar: air dan pendar cahaya
    n=2048;im=Image.new('L',(n,n),0);d=ImageDraw.Draw(im);k=n/(2*R);px=lambda c:[((x+R)*k,(z+R)*k) for x,z in c]
    for g in(AIR.geoms if hasattr(AIR,'geoms') else [AIR]):
        if g.geom_type!='Polygon':continue
        d.polygon(px(g.exterior.coords),fill=255);[d.polygon(px(i.coords),fill=0) for i in g.interiors]
    m=1024;gl=Image.new('L',(m,m),0);d=ImageDraw.Draw(gl);k=m/(2*R);px=lambda c:[((x+R)*k,(z+R)*k) for x,z in c]
    for w,c,j,l,_ in J:d.line(px(l.coords),fill=255 if LB[c]>=10 else 190 if LB[c]>=8 else 105,width=2 if LB[c]>=8 else 1)
    g=np.asarray(gl,float);bb=Image.new('L',(m,m),0);d=ImageDraw.Draw(bb);[d.polygon(px(p.exterior.coords),fill=150) for p in poly]
    G=gaussian_filter(g,2.2)*1.0+gaussian_filter(g,9)*1.1+gaussian_filter(np.asarray(bb,float),7)*.55
    G=np.clip(G,0,255).astype('uint8')
    def b64(i,f,**kw):
        o=io.BytesIO();i.save(o,f,**kw);return 'data:image/%s;base64,'%f.lower()+base64.b64encode(o.getvalue()).decode()
    # --- pohon
    wa=np.asarray(im);occ=np.asarray(bb)>0;jl=np.asarray(gl)>0;T=[];coba=0;mau={'A':7000,'B':11000,'C':5000,'D':6500}[K]
    while len(T)<mau and coba<400000:
        coba+=1;u=random.random()**.75*R*1.0;a=random.random()*2*math.pi;x,z=u*math.cos(a),u*math.sin(a)
        i,j=int((z+R)/(2*R)*n),int((x+R)/(2*R)*n);i2,j2=i//2,j//2
        if not(2<i<n-3 and 2<j<n-3):continue
        if wa[i-2:i+3,j-2:j+3].any() or occ[i2-1:i2+2,j2-1:j2+2].any() or jl[i2-1:i2+2,j2-1:j2+2].any():continue
        T+=[round(x),round(z)]if 0 else [(round(x),round(z))]
    ar=lambda c:[round(v*10) for p in c for v in p]
    def ccw(p):
        c=list(p.exterior.coords)[:-1]
        return c[::-1] if p.exterior.is_ccw else c
    KH={'255357401','442556404','326203071','442556405','374506947'}
    OUT[K]=dict(R=R,b=[[round(h*10)]+ar(ccw(p)) for w,h,p,ty,nm in B if w not in KH],r=[[round(LB[c]*10),j]+ar(l.coords) for w,c,j,l,nm in J],l=[[round(x*10),round(z*10),u,round(s,2)] for x,z,u,s in lam],t=[v for p in T for v in p],air=b64(im,'PNG',optimize=True),pd=b64(Image.fromarray(G),'JPEG',quality=88))
    print(K,'bangunan',len(B),'jalan',len(J),'lampu',len(lam),'pohon',len(T))
    # peta cek
    z=3;c=Image.new('RGB',(1000,1000),'#18203a');d=ImageDraw.Draw(c);
    RR=700 if K!='D' else 2000;k=1000/(2*RR);cz=0 if K!='D' else 900;px=lambda c:[((x+RR)*k,(y+RR-cz)*k) for x,y in c]
    for g in(AIR.geoms if hasattr(AIR,'geoms') else [AIR]):
        if g.geom_type=='Polygon':d.polygon(px(g.exterior.coords),fill='#2f6fb0');[d.polygon(px(i.coords),fill='#18203a') for i in g.interiors]
    for w,cc,j,l,_ in J:d.line(px(l.coords),fill='#ff5' if j else '#f90' if LB[cc]>=8 else '#865',width=2)
    for w,h,p,ty,nm in B:d.polygon(px(p.exterior.coords),fill='#f55' if w in KH else '#9ab')
    c.save(f'peta-{K}.png')
    if K=='D':
        for w,h,p,ty,nm in B:
            if math.hypot(p.centroid.x-50,p.centroid.y-0)<150:print('dekat IC',w,h,ty,nm,round(p.area),[tuple(round(v) for v in c) for c in p.exterior.coords][:14])
    if K in'BD':
        for w,cc,j,l,nm in J:
            if j and l.length>200:print('jembatan',w,cc,nm,[tuple(round(v) for v in c) for c in l.coords])
    if K in'AD':
        tg=Point(-420,560) if K=='A' else Point(-150,-330)
        for w,cc,j,l,nm in sorted(J,key=lambda q:q[3].distance(tg))[:14]:
            if cc in('residential','living_street') and l.length>70:print('calon',K,w,nm,round(l.length),round(l.distance(tg)),[tuple(round(v) for v in c) for c in l.coords][:6])
    if K=='A':
        for w,cc,j,l,nm in J:
            if l.distance(Point(0,0))<0:print('jalan dekat masjid',w,cc,nm,[tuple(round(v) for v in c) for c in l.coords][:8])
open(sys.argv[2],'w').write('/* Data peta (c) kontributor OpenStreetMap, lisensi ODbL */\nwindow.KOTA='+json.dumps(OUT,separators=(',',':'))+';\n')
