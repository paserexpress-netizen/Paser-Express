"""Dicari: memotong rekaman Alvar (pengumuman), Citra (penanya), Kalandra (yang dicari) per kalimat, menempatkannya, lalu membuat kata.js"""
import subprocess,re,json,os,math,struct
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/assets/audio')
# (penutur, detik awal kata pertama, detik akhir kata terakhir, jeda sebelum kalimat, kata=awal-akhir di rekaman mentah)
L=[('A',.35,'Dicari! 1.253 1.92|Orang 2.16 2.4|yang 2.48 2.56|sudah 2.64 2.88|kangen 2.96 3.28|rumah. 3.36 3.72'),
('C',.3,'Ciri-cirinya .773 1.28|apa? 1.36 1.72'),
('A',.3,'Satu. 4.56 4.96|Kalender 5.12 5.52|di 5.6 5.68|mess, 5.84 6.12|sudah 6.24 6.48|penuh 6.56 6.84|coretan. 6.88 7.64'),
('A',.45,'Dua. 7.92 8.36|Tas 8.56 8.72|sudah 8.76 8.96|rapi, 9.04 9.56|padahal 9.68 10.08|cutinya 10.16 10.48|masih 10.56 10.72|seminggu 10.76 11.04|lagi. 11.12 11.76'),
('A',.45,'Tiga. 11.973 12.4|Tiap 12.56 12.72|ditelepon 12.8 13.2|Ibu, 13.28 13.72|jawabnya, 13.84 14.48|sebentar 14.64 14.88|lagi 14.96 15.2|pulang, 15.24 15.56|Bu. 15.6 16'),
('C',.45,'Terakhir 2.24 2.56|terlihat, 2.64 3.32|di 3.44 3.52|mana? 3.68 3.88'),
('A',.35,'Di 16.309 16.36|depan 16.4 16.64|mess. 16.72 17.4|Duduk 17.44 17.84|di 17.92 18|atas 18.16 18.32|tas. 18.4 19'),
('K',.3,'Eh, .14 .32|sebentar! .4 .84|Lho, 1.84 2.2|itu 2.32 2.56|kan 2.68 2.8|saya! 2.84 3.68'),
('C',.25,'Ketemu! 4.434 5.08|Ayo, 5.28 5.64|antar 5.68 5.92|pulang! 5.96 6.44'),
('A',.35,'Dijemput 19.28 19.6|di 19.68 19.76|tempat, 19.92 20.36|diantar 20.48 20.96|sampai 21.04 21.24|depan 21.28 21.44|rumah. 21.52 22.08'),
('C',.9,'Kamu 6.714 6.881|kenal 6.961 7.121|orangnya? 7.281 7.974|Tag 8.028 8.081|sekarang! 8.161 8.881'),
('C',.6,'Travel? .081 .801','C2'),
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
buat(range(len(L)),'vo-dicari.mp3');AM={}
for s in 'ACK':
    buat([i for i in range(len(L)) if L[i][0]==s],'/tmp/amp.wav');raw=subprocess.run(['ffmpeg','-v','error','-i','/tmp/amp.wav','-ac','1','-ar','12000','-f','f32le','-'],capture_output=True).stdout
    x=struct.unpack(f'{len(raw)//4}f',raw);A=[]
    for i in range(int(DUR*30)+1):
        w=x[max(0,i*400-240):i*400+260] or [0];A.append(math.sqrt(sum(v*v for v in w)/len(w)))
    p=sorted(v for v in A if v>.01);p=p[int(len(p)*.9)];AM[s]=[round(min(1,v/p)**.75,3) if v/p>.06 else 0 for v in A]
open('../../kata.js','w').write('window.KATA='+json.dumps(K,ensure_ascii=False)+f';\nwindow.DURASI={DUR:.4f};\nwindow.AMPL='+json.dumps(AM)+';\n')
for i,p in enumerate(P):print(i,L[i][0],p,round(G[i],1),L[i][2][:14])
print('durasi',DUR)
