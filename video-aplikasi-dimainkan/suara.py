"""Video Ini Bisa Dimainkan: memotong rekaman Citra (pemandu) dan Alvar (pemain) per kalimat, memberi jeda untuk penonton, lalu membuat kata.js"""
import subprocess,re,json,os,math,struct
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/assets/audio')
# (penutur, detik awal kata pertama, detik akhir kata terakhir, jeda sebelum kalimat, kata=awal-akhir di rekaman mentah)
L=[('C',.08,'Video 1.098 1.16|ini 1.2 1.36|bisa 1.413 1.52|dimainkan! 1.6 2.28|Siapkan 2.4 2.8|jarimu! 2.88 3.4'),
('A',.08,'Main 1.024 1.09|apa? 1.12 1.6'),
('C',.08,'Pesan 3.593 3.76|travel! 3.84 4.4|Di 4.48 4.56|aplikasi 4.64 5.12|Paser 5.28 5.52|Express! 5.6 6.24'),
('C',.28,'Satu! 6.48 6.933|Mau 7.04 7.12|ke 7.2 7.24|mana? 7.28 7.8|Screenshot 7.92 8.32|sekarang! 8.4 9'),
('A',1.95,'Samarinda! 2.027 2.56|Sekalian 2.72 2.96|jenguk 3.04 3.2|mertua! 3.24 3.84'),
('C',.22,'Pilih 9.2 9.44|tanggal 9.52 9.84|dan 9.92 10|jamnya. 10.08 10.886'),
('C',.3,'Dua! 10.954 11.467|Pilih 11.493 11.68|kursi. 11.76 12.36|Screenshot 12.4 12.8|lagi! 12.88 13.531'),
('A',1.9,'Dapat! 4.072 4.64|Paling 4.72 4.96|depan! 5.04 5.6'),
('C',.08,'Itu 13.867 13.96|kursi 14 14.24|sopir, 14.32 14.84|Var! 14.88 15.44'),
('A',.06,'Oh, 6.032 6.12|geser, 6.16 6.52|geser! 6.56 7.36'),
('C',.3,'Tiga! 15.673 16.2|Mau 16.24 16.32|dijemput 16.4 16.64|di 16.72 16.8|rumah? 16.92 17.32|Ketuk 17.36 17.6|dua 17.68 17.8|kali! 17.84 18.28'),
('A',1.25,'Sebentar! 7.593 8.133|Masih 8.187 8.32|pakai 8.36 8.48|sarung! 8.56 9.16'),
('C',.32,'Terakhir, 18.545 19|kirim 19.04 19.28|ke 19.36 19.4|WhatsApp 19.44 19.76|admin. 19.84 20.347|Begitu 20.373 20.56|dikonfirmasi, 20.64 21.48|kursimu 21.52 21.92|dikunci! 21.973 22.56'),
('A',.12,'Nggak 9.44 9.52|perlu 9.6 9.76|unduh? 9.84 10.4'),
('C',.08,'Nggak 22.793 22.96|perlu! 23.08 23.72|Tinggal 23.76 24|buka, 24.133 24.44|langsung 24.48 24.8|pesan! 25 25.32'),
('C',.32,'Kamu 25.52 25.68|dapat 25.72 25.92|kota 25.973 26.08|mana? 26.16 26.747|Kursi 26.773 26.96|berapa? 27.04 27.64|Tulis 27.68 27.84|di 27.92 28|komentar! 28.107 28.72'),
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
    V=1.0 if i>15 else 1.14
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
buat(range(len(L)),'vo-dimainkan.mp3');AM={}
for s in 'AC':
    buat([i for i in range(len(L)) if L[i][0]==s],'/tmp/amp.wav');raw=subprocess.run(['ffmpeg','-v','error','-i','/tmp/amp.wav','-ac','1','-ar','12000','-f','f32le','-'],capture_output=True).stdout
    x=struct.unpack(f'{len(raw)//4}f',raw);A=[]
    for i in range(int(DUR*30)+1):
        w=x[max(0,i*400-240):i*400+260] or [0];A.append(math.sqrt(sum(v*v for v in w)/len(w)))
    p=sorted(v for v in A if v>.01);p=p[int(len(p)*.9)];AM[s]=[round(min(1,v/p)**.75,3) if v/p>.06 else 0 for v in A]
open('../../kata.js','w').write('window.KATA='+json.dumps(K,ensure_ascii=False)+f';\nwindow.DURASI={DUR:.4f};\nwindow.AMPL='+json.dumps(AM)+';\n')
for i,p in enumerate(P):print(i,L[i][0],p,round(G[i],1),L[i][2][:14])
print('durasi',DUR)
