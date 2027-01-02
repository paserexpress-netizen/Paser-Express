"""Tur Kilat Website: memotong rekaman Citra (pemandu) dan Alvar (penumpang) per kalimat, lalu membuat kata.js"""
import subprocess,re,json,os,math,struct
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/assets/audio')
# (penutur, detik awal kata pertama, detik akhir kata terakhir, jeda sebelum kalimat, kata=awal-akhir di rekaman mentah)
L=[('C',.1,'Company 1.244 1.28|profile 1.48 1.68|itu 1.8 1.92|biasanya 2 2.4|tebal, 2.52 3.12|bikin 3.2 3.36|ngantuk! 3.44 4.24'),
('C',.12,'Bangun, 4.48 4.92|Var! 4.96 5.4'),
('A',.12,'Hah? .958 1.283|Sudah 1.443 1.603|sampai 1.683 1.843|mana? 2.003 2.263'),
('C',.06,'Yang 5.52 5.6|ini 5.68 5.84|bisa 5.88 6|dimainkan! 6.08 6.907|Ayo 6.933 7.04|naik! 7.12 7.56'),
('C',.55,'Tekan 7.827 7.92|hurufnya, 7.96 8.52|keluar 8.64 8.96|artinya! 9.04 9.6'),
('A',.12,'A, 2.705 2.843|amanah! 2.963 3.643|S, 3.763 3.963|solutif! 4.003 4.683'),
('C',.5,'Pilih 9.84 10|kamu 10.08 10.24|siapa. 10.32 10.907|Warga 10.933 11.12|Paser, 11.2 11.72|perantau, 11.84 12.52|atau 12.56 12.88|pelanggan 12.96 13.28|jastip? 13.36 13.92'),
('A',.08,'Aku 4.947 5.043|perantau! 5.123 5.963|Kangen 6.083 6.323|masakan 6.403 6.723|ibu! 6.803 7.283'),
('C',.1,'Nah, 14.224 14.52|begini 14.56 15|cara 15.04 15.2|kami 15.28 15.44|melayanimu! 15.48 16.4'),
('C',.6,'Geser 16.633 16.88|mobilnya! 16.92 17.707|Dari 17.733 17.92|rumah, 18.04 18.44|sampai 18.48 18.8|depan 18.88 19.04|pintu! 19.12 19.687'),
('C',.55,'Sekarang 19.76 20.16|isi 20.24 20.4|kursinya! 20.44 21.206'),
('A',.55,'Kalau 7.515 7.603|cuma 7.643 7.763|aku 7.843 7.923|sendiri? 8.003 8.523'),
('C',.12,'Satu 21.28 21.52|orang 21.68 21.84|pun, 22.04 22.32|tetap 22.4 22.56|berangkat! 22.64 23.16'),
('C',.6,'Putar 23.427 23.52|kotanya! 23.6 24.347|Empat 24.373 24.48|belas 24.56 24.72|jadwal, 24.8 25.4|semua 25.44 25.76|kelihatan! 25.84 26.6'),
('A',.5,'Kok 8.71 8.723|aku 8.803 8.883|nggak 8.963 9.083|ngantuk, 9.123 9.563|ya? 9.603 10.003'),
('C',.06,'Soalnya 27.12 27.6|kamu 27.64 27.92|yang 28 28.16|main! 28.44 28.84'),
('C',.3,'Kamu 29.16 29.2|tim 29.28 29.36|huruf, 29.44 30|tim 30.08 30.24|kursi, 30.28 30.84|atau 30.88 31.28|tim 31.36 31.44|kota? 31.48 31.92|Tulis 32.08 32.32|di 32.36 32.4|komentar! 32.48 33.2'),
('C',.36,'Travel? .081 .801','C2'),
('A',.08,'Ingatnya... .16 .88|Paser 1.04 1.44|Express! 1.52 2.4','A2'),
('C',.2,'Simple. 1.441 1.881|On 2.081 2.241|time. 2.321 2.921|Professional. 3.041 4.081','C2')]
SRC={'A':'vo-alvar-mentah.mp3','C':'vo-citra-mentah.mp3','A2':'vo-alvar-penutup.mp3','C2':'vo-citra-penutup.mp3'};SK=list(SRC);BR=[x[3] if len(x)>3 else x[0] for x in L]   # BR = berkas sumber tiap kalimat
def hening(f):
    r=subprocess.run(['ffmpeg','-i',f,'-af','silencedetect=n=-36dB:d=0.07','-f','null','-'],capture_output=True,text=True).stderr
    a=[float(x) for x in re.findall(r'silence_start: (-?[\d.]+)',r)];b=[float(x) for x in re.findall(r'silence_end: ([\d.]+)',r)]
    return list(zip(a,b+[1e9]*(len(a)-len(b))))
HN={k:hening(f) for k,f in SRC.items()}
T=0;K=[];F=[];P=[]
for i,(s,jeda,w,*_) in enumerate(L):
    V=1.0 if i>16 else 1.17
    W=[(x.rsplit(' ',2)) for x in w.split('|')];W=[(a,float(b),float(c)) for a,b,c in W]
    a,b=W[0][1],W[-1][2];h=HN[BR[i]]
    ea=[y for x,y in h if a-.35<y<a+.05];xb=[x for x,y in h if W[-1][1]+.12<x<b+.25]
    a2=max(0,min(ea,key=lambda y:abs(y-a))-.05) if ea else max(0,a-.05)
    b2=max(xb)+.07 if xb else b+.03
    T+=jeda;P.append((round(a2,3),round(b2,3),round(T,3)))
    for (x,p,q) in W:K.append(dict(t0=round(T+max(0,p-a2)/V,3),t1=round(T+(min(q,b2)-a2)/V,3),w=x,g=i,s=s))
    d=(b2-a2)/V;ms=int(T*1000);pa=''
    F.append(f"[{SK.index(BR[i])}:a]atrim={a2}:{b2},asetpts=PTS-STARTPTS,aresample=44100,atempo={V},afade=t=in:d=0.012,afade=t=out:st={d-.04:.3f}:d=0.04{pa},volume=@V{i}@,adelay={ms}|{ms}[s{i}]");T+=d
DUR=math.ceil((T+2.4)*30)/30
def rms(i):
    s=BR[i];a,b,_=P[i];
    m=re.findall(r'mean_volume: ([-\d.]+)',subprocess.run(['ffmpeg','-ss',str(a),'-to',str(b),'-i',SRC[s],'-af','volumedetect','-f','null','-'],capture_output=True,text=True).stderr);return float(m[0])
G=[rms(i) for i in range(len(L))];md=sorted(G)[len(G)//2]
F=[f.replace(f'@V{i}@',f'{max(-5,min(6,(md-G[i])*.8)):.2f}dB') for i,f in enumerate(F)]
def buat(idx,o):subprocess.run(['ffmpeg','-y','-v','error',*[y for k in SK for y in('-i',SRC[k])],'-filter_complex',';'.join(F[i] for i in idx)+';'+''.join(f'[s{i}]' for i in idx)+f'amix=inputs={len(idx)}:normalize=0,apad=whole_dur={DUR},atrim=0:{DUR}[o]','-map','[o]','-ac','1']+(['-b:a','192k'] if o.endswith('mp3') else [])+[o],check=True)
buat(range(len(L)),'vo-tur.mp3');AM={}
for s in 'AC':
    buat([i for i in range(len(L)) if L[i][0]==s],'/tmp/amp.wav');raw=subprocess.run(['ffmpeg','-v','error','-i','/tmp/amp.wav','-ac','1','-ar','12000','-f','f32le','-'],capture_output=True).stdout
    x=struct.unpack(f'{len(raw)//4}f',raw);A=[]
    for i in range(int(DUR*30)+1):
        w=x[max(0,i*400-240):i*400+260] or [0];A.append(math.sqrt(sum(v*v for v in w)/len(w)))
    p=sorted(v for v in A if v>.01);p=p[int(len(p)*.9)];AM[s]=[round(min(1,v/p)**.75,3) if v/p>.06 else 0 for v in A]
open('../../kata.js','w').write('window.KATA='+json.dumps(K,ensure_ascii=False)+f';\nwindow.DURASI={DUR:.4f};\nwindow.AMPL='+json.dumps(AM)+';\n')
for i,p in enumerate(P):print(i,L[i][0],p,round(G[i],1),L[i][2][:14])
print('durasi',DUR)
