"""Rapat Barang Bawaan: memotong rekaman Citra (koper), Kalandra (charger, sandal), Alvar (kardus) per kalimat, menempatkannya, lalu membuat kata.js"""
import subprocess,re,json,os,math,struct
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/assets/audio')
# (penutur, detik awal kata pertama, detik akhir kata terakhir, jeda sebelum kalimat, kata=awal-akhir di rekaman mentah)
L=[('C',.42,'Selamat 1.04 1.28|malam, 1.36 1.76|semuanya. 1.84 2.6|Rapat 2.8 3.04|barang 3.16 3.28|bawaan, 3.36 3.88|dimulai! 4 4.68'),
('C',.55,'Siapa, 5.24 5.8|yang 5.84 6|paling 6.053 6.16|sering 6.24 6.4|ketinggalan? 6.48 7.16'),
('K',.35,'Saya, 1.76 2.04|Bu. 2.08 2.44|Charger. 2.64 3.36|Selalu 3.813 4|ditinggal 4.08 4.48|di 4.56 4.64|colokan. 4.8 5.8'),
('C',.3,'Charger! 7.44 8.08|Masuk 8.24 8.48|tas, 8.6 8.84|sekarang! 8.96 9.6'),
('C',.85,'Sandal, 9.989 10.52|hadir? 10.64 11.24'),
('K',.3,'Hadir, 6.312 6.6|Bu. 6.64 7.12|Tapi, 7.36 7.96|baru 8.08 8.24|sebelah. 8.32 9.04'),
('A',.6,'Halo, .08 .64|permisi! .72 1.52|Kardus 1.84 2|oleh-oleh, 2.08 2.76|mau 2.88 3.04|ikut 3.12 3.2|juga! 3.24 3.76'),
('C',.3,'Lho! 11.52 11.973|Berangkat 12.027 12.24|saja 12.32 12.56|belum! 12.64 13.4'),
('A',.25,'Latihan 4.88 5.28|dulu, 5.32 5.64|Bu. 5.68 5.96'),
('C',.6,'Terakhir. 13.745 14.4|Besok 14.56 14.8|ke 14.84 14.88|terminal, 14.96 15.56|naik 15.68 15.84|apa? 16.04 16.4'),
('K',.25,'Nggak 9.273 9.44|perlu, 9.52 9.8|Bu! 9.84 10.2|Dijemput 10.32 10.72|di 10.8 10.88|depan 10.92 11.12|rumah! 11.2 11.92'),
('C',1.0,'Rapat 16.64 16.88|selesai. 16.92 17.64|Semua 17.68 17.92|tidur, 18.04 18.56|besok 18.64 18.8|berangkat! 18.88 19.52'),
('A',.2,'Siap, 6.4 6.747|Bu! 6.853 7.2'),
('C',.75,'Kalau 19.76 20|kamu, 20.04 20.72|apa 20.8 21.04|yang 21.12 21.2|paling 21.28 21.44|sering 21.52 21.68|ketinggalan? 21.76 22.56'),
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
buat(range(len(L)),'vo-rapat.mp3');AM={}
for s in 'ACK':
    buat([i for i in range(len(L)) if L[i][0]==s],'/tmp/amp.wav');raw=subprocess.run(['ffmpeg','-v','error','-i','/tmp/amp.wav','-ac','1','-ar','12000','-f','f32le','-'],capture_output=True).stdout
    x=struct.unpack(f'{len(raw)//4}f',raw);A=[]
    for i in range(int(DUR*30)+1):
        w=x[max(0,i*400-240):i*400+260] or [0];A.append(math.sqrt(sum(v*v for v in w)/len(w)))
    p=sorted(v for v in A if v>.01);p=p[int(len(p)*.9)];AM[s]=[round(min(1,v/p)**.75,3) if v/p>.06 else 0 for v in A]
open('../../kata.js','w').write('window.KATA='+json.dumps(K,ensure_ascii=False)+f';\nwindow.DURASI={DUR:.4f};\nwindow.AMPL='+json.dumps(AM)+';\n')
for i,p in enumerate(P):print(i,L[i][0],p,round(G[i],1),L[i][2][:14])
print('durasi',DUR)
