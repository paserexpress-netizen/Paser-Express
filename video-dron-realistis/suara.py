"""Dron malam: memotong rekaman Alvar per kalimat, menempatkannya, lalu membuat kata.js"""
import subprocess,re,json,os,math,struct
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/assets/audio')
# (penutur, detik awal kata pertama, detik akhir kata terakhir, jeda sebelum kalimat, kata=awal-akhir di rekaman mentah)
L=[('A',1.2,'Malam 1.041 1.441|di 1.521 1.601|Tanah 1.681 1.841|Grogot. 1.881 2.521'),
('A',5.3,'Ada 2.881 2.961|yang 3.041 3.121|malam 3.201 3.441|ini, 3.521 4.161|akhirnya 4.241 4.641|pulang. 4.721 5.201'),
('A',9.7,'Dijemput 5.641 6.001|di 6.041 6.081|depan 6.161 6.321|pintu. 6.401 6.881'),
('A',14.0,'Melintasi 7.343 7.841|Jembatan 7.921 8.321|Pulau 8.401 8.641|Balang. 8.801 9.281'),
('A',21.0,'Balikpapan, 9.654 10.401|masih 10.641 10.881|menyala. 10.961 11.441'),
('A',26.2,'Lalu 11.842 12.082|Mahakam. 12.202 12.922'),
('A',30.6,'Dan 13.122 13.202|Samarinda, 13.282 14.082|yang 14.322 14.402|menunggu. 14.482 15.042'),
('A',36.2,'Satu 15.522 15.762|malam. 15.842 16.402'),
('A',.35,'Tiga 16.722 16.962|kota. 17.042 17.522'),
('A',.45,'Satu 17.842 18.082|tujuan: 18.162 18.962|rumah. 19.042 19.762'),
('C',1.1001,'Travel? .081 .801','C2'),
('A',.1,'Ingatnya... .16 .88|Paser 1.04 1.44|Express! 1.52 2.4','A2'),
('C',.3,'Simple. 1.441 1.881|On 2.081 2.241|time. 2.321 2.921|Professional. 3.041 4.081','C2')]
SRC={'A':'vo-alvar-mentah.mp3','A2':'vo-alvar-penutup.mp3','C2':'vo-citra-penutup.mp3'};SK=list(SRC);BR=[x[3] if len(x)>3 else x[0] for x in L]   # BR = berkas sumber tiap kalimat
def hening(f):
    r=subprocess.run(['ffmpeg','-i',f,'-af','silencedetect=n=-36dB:d=0.07','-f','null','-'],capture_output=True,text=True).stderr
    a=[float(x) for x in re.findall(r'silence_start: (-?[\d.]+)',r)];b=[float(x) for x in re.findall(r'silence_end: ([\d.]+)',r)]
    return list(zip(a,b+[1e9]*(len(a)-len(b))))
HN={k:hening(f) for k,f in SRC.items()}
T=0;K=[];F=[];P=[]
for i,(s,jeda,w,*_) in enumerate(L):
    V=1.0
    W=[(x.rsplit(' ',2)) for x in w.split('|')];W=[(a,float(b),float(c)) for a,b,c in W]
    a,b=W[0][1],W[-1][2];h=HN[BR[i]]
    ea=[y for x,y in h if a-.35<y<a+.3];xb=[x for x,y in h if W[-1][1]+.12<x<b+.25]
    a2=max(0,min(ea,key=lambda y:abs(y-a))-.04) if ea else max(0,a-.02)
    b2=max(xb)+.07 if xb else b+.03
    T=(jeda if jeda>1.15 else T+jeda);P.append((round(a2,3),round(b2,3),round(T,3)))
    for (x,p,q) in W:K.append(dict(t0=round(T+max(0,p-a2)/V,3),t1=round(T+(min(q,b2)-a2)/V,3),w=x,g=i,s=s))
    d=(b2-a2)/V;ms=int(T*1000);pa=''
    F.append(f"[{SK.index(BR[i])}:a]atrim={a2}:{b2},asetpts=PTS-STARTPTS,aresample=44100,atempo={V},afade=t=in:d=0.012,afade=t=out:st={d-.04:.3f}:d=0.04{pa},volume=@V{i}@,adelay={ms}|{ms}[s{i}]");T+=d
DUR=math.ceil((T+3.1)*30)/30
def rms(i):
    s=BR[i];a,b,_=P[i];
    m=re.findall(r'mean_volume: ([-\d.]+)',subprocess.run(['ffmpeg','-ss',str(a),'-to',str(b),'-i',SRC[s],'-af','volumedetect','-f','null','-'],capture_output=True,text=True).stderr);return float(m[0])
G=[rms(i) for i in range(len(L))];md=sorted(G)[len(G)//2]
F=[f.replace(f'@V{i}@',f'{max(-5,min(6,(md-G[i])*.8)):.2f}dB') for i,f in enumerate(F)]
def buat(idx,o):subprocess.run(['ffmpeg','-y','-v','error',*[y for k in SK for y in('-i',SRC[k])],'-filter_complex',';'.join(F[i] for i in idx)+';'+''.join(f'[s{i}]' for i in idx)+f'amix=inputs={len(idx)}:normalize=0,apad=whole_dur={DUR},atrim=0:{DUR}[o]','-map','[o]','-ac','1']+(['-b:a','192k'] if o.endswith('mp3') else [])+[o],check=True)
buat(range(len(L)),'vo-dron.mp3');AM={}
for s in 'AC':
    buat([i for i in range(len(L)) if L[i][0]==s],'/tmp/amp.wav');raw=subprocess.run(['ffmpeg','-v','error','-i','/tmp/amp.wav','-ac','1','-ar','12000','-f','f32le','-'],capture_output=True).stdout
    x=struct.unpack(f'{len(raw)//4}f',raw);A=[]
    for i in range(int(DUR*30)+1):
        w=x[max(0,i*400-240):i*400+260] or [0];A.append(math.sqrt(sum(v*v for v in w)/len(w)))
    p=sorted(v for v in A if v>.01);p=p[int(len(p)*.9)];AM[s]=[round(min(1,v/p)**.75,3) if v/p>.06 else 0 for v in A]
open('../../kata.js','w').write('window.KATA='+json.dumps(K,ensure_ascii=False)+f';\nwindow.DURASI={DUR:.4f};\nwindow.AMPL='+json.dumps(AM)+';\n')
for i,p in enumerate(P):print(i,L[i][0],p,round(G[i],1),L[i][2][:14])
print('durasi',DUR)
