"""24 Jam: memotong rekaman Alvar (pengumuman), Citra (petugas loket), Kalandra (yang penasaran) per kalimat, menempatkannya, lalu membuat kata.js"""
import subprocess,re,json,os,math,struct
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/assets/audio')
# (penutur, detik awal kata pertama, detik akhir kata terakhir, jeda sebelum kalimat, kata=awal-akhir di rekaman mentah)
L=[('K',.45,'Jam 1.52 1.68|tiga 1.72 1.92|pagi. 2 2.64|Pasti 2.8 3.12|tutup! 3.2 3.8'),
('C',.3,'Ada! .96 1.48'),
('K',.95,'Jam 4.08 4.24|enam 4.28 4.4|pagi? 4.48 5.12'),
('C',.25,'Ada 1.806 1.84|juga! 1.92 2.507'),
('K',.95,'Siang 5.493 5.68|bolong? 5.76 6.4'),
('C',.25,'Tetap 2.88 3.04|ada! 3.2 3.84'),
('K',.95,'Kalau 6.787 6.84|sore? 6.88 7.4'),
('C',.25,'Ada 4.16 4.4|terus! 4.48 5.36'),
('K',.95,'Tengah 7.735 7.84|malam! 7.92 8.64'),
('C',.3,'Masih 6.04 6.32|ada! 6.4 7.04'),
('K',.75,'Kalian 9.48 9.76|nggak 9.8 10|tidur 10.12 10.4|kah? 10.48 10.88'),
('C',.4,'Kamu 7.273 7.44|saja 7.52 7.84|yang 7.92 8|tidur. 8.08 8.747|Di 8.773 8.8|mobil! 8.88 9.56'),
('A',1.2,'Selalu .88 1.28|ada, 1.36 1.72|tiap 1.84 2.08|waktu. 2.16 2.64'),
('A',.4,'Pasti 2.88 3.24|berangkat! 3.28 3.92'),
('A',.4,'Ada 4.16 4.32|terus, 4.4 4.92|dua 5.04 5.2|puluh 5.28 5.36|empat 5.44 5.6|jam! 5.68 6.16'),
('C',.9,'Jam 9.84 9.92|berapa 10 10.24|pun, 10.32 10.68|chat 10.8 10.96|saja! 11 11.68'),
('C',.65,'Travel? .081 .801','C2'),
('A',.1,'Ingatnya... .16 .88|Paser 1.04 1.44|Express! 1.52 2.4','A2'),
('C',.3,'Simple. 1.441 1.881|On 2.081 2.241|time. 2.321 2.921|Professional. 3.041 4.081','C2')]
SRC={'A':'vo-alvar-mentah.mp3','C':'vo-citra-mentah.mp3','K':'vo-kalandra-mentah.mp3','A2':'vo-alvar-penutup.mp3','C2':'vo-citra-penutup.mp3'};SK=list(SRC);BR=[x[3] if len(x)>3 else x[0] for x in L]   # BR = berkas sumber tiap kalimat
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
    T+=jeda;P.append((round(a2,3),round(b2,3),round(T,3)))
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
buat(range(len(L)),'vo-24-jam.mp3');AM={}
for s in 'ACK':
    buat([i for i in range(len(L)) if L[i][0]==s],'/tmp/amp.wav');raw=subprocess.run(['ffmpeg','-v','error','-i','/tmp/amp.wav','-ac','1','-ar','12000','-f','f32le','-'],capture_output=True).stdout
    x=struct.unpack(f'{len(raw)//4}f',raw);A=[]
    for i in range(int(DUR*30)+1):
        w=x[max(0,i*400-240):i*400+260] or [0];A.append(math.sqrt(sum(v*v for v in w)/len(w)))
    p=sorted(v for v in A if v>.01);p=p[int(len(p)*.9)];AM[s]=[round(min(1,v/p)**.75,3) if v/p>.06 else 0 for v in A]
open('../../kata.js','w').write('window.KATA='+json.dumps(K,ensure_ascii=False)+f';\nwindow.DURASI={DUR:.4f};\nwindow.AMPL='+json.dumps(AM)+';\n')
for i,p in enumerate(P):print(i,L[i][0],p,round(G[i],1),L[i][2][:14])
print('durasi',DUR)
