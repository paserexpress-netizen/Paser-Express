"""Website vs Aplikasi: memotong rekaman Citra (tim aplikasi) dan Alvar (tim website) per kalimat, lalu membuat kata.js"""
import subprocess,re,json,os,math,struct
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/assets/audio')
# (penutur, jeda sebelum kalimat, kata awal akhir di rekaman mentah[, berkas])
L=[('C',.22,'Website .967 1.367|lawan 1.447 1.687|aplikasi! 1.767 2.607|Siapa 2.727 2.967|menang? 3.047 3.607'),
('A',.34,'Ronde .76 1.04|satu! 1.08 1.52|Website 1.68 2|duluan! 2.04 2.56'),
('A',.3,'Mau 2.75 2.88|lihat 2.92 3.04|rute? 3.12 3.48|Putar 3.6 3.84|kotanya! 3.88 4.44|Jadwal? 4.56 5.05|Empat 5.13 5.36|belas, 5.44 5.76|semua 5.92 6.32|ada! 6.48 6.96'),
('C',.42,'Cuma 3.83 4.007|dilihat? 4.047 4.6|Di 4.76 4.887|aplikasi, 4.967 5.65|langsung 5.767 6.087|pesan! 6.287 6.647'),
('C',.2,'Pilih 6.84 7.047|jam, 7.127 7.447|pilih 7.527 7.687|kursi, 7.767 8.207|isi 8.327 8.567|titik 8.647 8.807|jemput! 8.887 9.367'),
('C',.45,'Ronde 9.5 9.772|dua! 9.852 10.212|Kursi 10.332 10.532|depan, 10.572 10.972|punyaku! 11.052 11.65'),
('A',.24,'Curang! 7.1 7.8|Aku 7.84 7.92|masih 8 8.16|baca 8.2 8.4|jadwal! 8.56 9.05'),
('A',.3,'Oke, 9.25 9.8|jurus 9.92 10.16|terakhir! 10.24 10.62|Tombol 10.76 11.04|pesan 11.12 11.36|di 11.44 11.52|website! 11.6 12.02'),
('C',.95,'Lho! 11.94 12.1|Kok 12.34 12.412|aplikasiku 12.492 13.052|yang 13.092 13.132|kebuka? 13.212 13.62'),
('A',.12,'Rutenya 12.23 12.64|juga 12.68 12.8|sudah 12.88 13.04|terisi! 13.16 13.66'),
('C',.2,'Berarti 13.94 14.332|kita, 14.372 14.8|satu 14.9 15.212|tim? 15.292 15.55'),
('A',.12,'Satu 13.87 14.24|tim! 14.32 14.72|Lihat-lihat 14.773 15.2|di 15.24 15.28|website, 15.36 15.8|pesan 15.84 16.16|di 16.2 16.24|aplikasi! 16.32 16.98'),
('C',.42,'Tinggal 15.87 16.094|kirim 16.174 16.334|ke 16.414 16.454|admin. 16.494 16.94|Begitu 17.08 17.374|dikonfirmasi, 17.454 18.15|kursimu 18.28 18.654|dikunci! 18.734 19.25'),
('C',.42,'Kamu 19.53 19.776|tim 19.856 19.936|lihat-lihat 20.016 20.416|dulu, 20.496 20.9|atau 20.97 21.456|tim 21.536 21.616|langsung 21.696 21.95|pesan? 22.05 22.25|Tulis 22.46 22.656|di 22.736 22.776|komentar! 22.816 23.4'),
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
    V=1.0 if i>13 else 1.17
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
buat(range(len(L)),'vo-duel.mp3');AM={}
for s in 'AC':
    buat([i for i in range(len(L)) if L[i][0]==s],'/tmp/amp.wav');raw=subprocess.run(['ffmpeg','-v','error','-i','/tmp/amp.wav','-ac','1','-ar','12000','-f','f32le','-'],capture_output=True).stdout
    x=struct.unpack(f'{len(raw)//4}f',raw);A=[]
    for i in range(int(DUR*30)+1):
        w=x[max(0,i*400-240):i*400+260] or [0];A.append(math.sqrt(sum(v*v for v in w)/len(w)))
    p=sorted(v for v in A if v>.01);p=p[int(len(p)*.9)];AM[s]=[round(min(1,v/p)**.75,3) if v/p>.06 else 0 for v in A]
open('../../kata.js','w').write('window.KATA='+json.dumps(K,ensure_ascii=False)+f';\nwindow.DURASI={DUR:.4f};\nwindow.AMPL='+json.dumps(AM)+';\n')
for i,p in enumerate(P):print(i,L[i][0],p,round(G[i],1),L[i][2][:14])
print('durasi',DUR)
