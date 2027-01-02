"""Promo 5 kali gratis 1: memotong rekaman Alvar & Citra per kalimat, menempatkannya, lalu membuat kata.js"""
import subprocess,re,json,os,math,struct
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/assets/audio')
V=1.1   # tempo bicara
# (penutur, detik awal kata pertama, detik akhir kata terakhir, jeda sebelum kalimat, kata=awal-akhir di rekaman mentah)
L=[('A',.35,'Berangkat .08 .4|lima .48 .64|kali, .72 1.24|gratis 1.36 1.76|satu 1.84 2|kali! 2.08 2.6'),
('C',.2,'Hah, .08 .44|serius? .56 1.4'),
('A',.12,'Serius! 3.006 3.76|Promo 3.92 4.16|spesial 4.24 4.48|Januari. 4.56 5.24'),
('C',.45,'Caranya? 1.737 2.36'),
('A',.12,'Kumpulkan 5.56 5.84|lima 5.88 6|tiket, 6.08 6.56|di 6.64 6.72|jadwal 6.8 7.2|dan 7.28 7.36|rute 7.44 7.6|yang 7.68 7.76|sama. 7.84 8.2'),
('C',.4,'Satu... 2.8 3.68|dua... 3.92 4.68|tiga... 4.88 5.6|empat... 5.76 6.52|lima! 6.64 7.307'),
('A',.3,'Gratis 8.4 8.8|satu 8.84 8.96|tiket! 9.12 9.76'),
('C',.65,'Harus 7.657 7.76|berangkat 7.84 8.08|sendiri? 8.2 8.8'),
('A',.12,'Nggak! 10.062 10.667|Boleh 10.693 10.8|dikumpulkan 10.88 11.36|bareng. 11.48 12.04|Ajak 12.08 12.4|ibu, 12.48 12.92|kakak, 12.96 13.44|sahabat, 13.52 14.04|sampai 14.08 14.44|tetangga! 14.48 15.12'),
('C',.55,'Kalau 9.12 9.28|langsung 9.36 9.6|beli 9.68 9.84|lima 9.92 10.04|tiket? 10.08 10.68'),
('A',.12,'Bisa 15.467 15.52|juga! 15.6 16.32|Setiap 16.4 16.56|beli 16.64 16.8|lima 16.84 16.96|tiket 17.04 17.28|langsung, 17.44 17.84|gratis 17.92 18.24|satu. 18.28 18.88'),
('C',.55,'Tiket 10.96 11.12|gratisnya, 11.2 11.96|berlaku 12.08 12.48|satu 12.52 12.72|bulan 12.8 13.12|setelah 13.2 13.52|keberangkatan 13.6 14.08|kelima. 14.16 14.76'),
('C',.6,'Kalau .16 .48|reseller, .56 1.28|gimana? 1.6 2.32','C3'),
('A',.12,'Reseller .08 .48|juga .56 .72|dapat! .8 1.44|Kumpulkan 1.6 2|lima 2.08 2.2|tiket, 2.24 2.76|klaim 2.88 3.12|uang 3.2 3.28|tunai 3.36 3.68|senilai 3.76 4.08|satu 4.16 4.4|tiketnya! 4.48 5.2','A3'),
('A',.65,'Jadi, 18.96 19.56|siapa 19.6 19.84|yang 19.88 19.92|mau 20 20.08|kamu 20.12 20.24|ajak? 20.32 20.88'),
('C',.25,'Chat 15.04 15.2|WhatsApp 15.36 15.52|kami, 15.56 15.96|sekarang! 16.08 16.8'),
('C',.55,'Travel? .081 .801','C2'),
('A',.1,'Ingatnya... .16 .88|Paser 1.04 1.44|Express! 1.52 2.4','A2'),
('C',.3,'Simple. 1.441 1.881|On 2.081 2.241|time. 2.321 2.921|Professional. 3.041 4.081','C2')]
SRC={'A':'vo-alvar-mentah.mp3','C':'vo-citra-mentah.mp3','A2':'vo-alvar-penutup.mp3','C2':'vo-citra-penutup.mp3','A3':'vo-alvar-reseller.mp3','C3':'vo-citra-reseller.mp3'};SK=list(SRC);BR=[x[3] if len(x)>3 else x[0] for x in L]   # BR = berkas sumber tiap kalimat
def hening(f):
    r=subprocess.run(['ffmpeg','-i',f,'-af','silencedetect=n=-36dB:d=0.07','-f','null','-'],capture_output=True,text=True).stderr
    a=[float(x) for x in re.findall(r'silence_start: (-?[\d.]+)',r)];b=[float(x) for x in re.findall(r'silence_end: ([\d.]+)',r)]
    return list(zip(a,b+[1e9]*(len(a)-len(b))))
HN={k:hening(f) for k,f in SRC.items()}
T=0;K=[];F=[];P=[]
for i,(s,jeda,w,*_) in enumerate(L):
    V=1.0 if i>=16 or i==5 else 1.06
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
buat(range(len(L)),'vo-promo.mp3');AM={}
for s in 'AC':
    buat([i for i in range(len(L)) if L[i][0]==s],'/tmp/amp.wav');raw=subprocess.run(['ffmpeg','-v','error','-i','/tmp/amp.wav','-ac','1','-ar','12000','-f','f32le','-'],capture_output=True).stdout
    x=struct.unpack(f'{len(raw)//4}f',raw);A=[]
    for i in range(int(DUR*30)+1):
        w=x[max(0,i*400-240):i*400+260] or [0];A.append(math.sqrt(sum(v*v for v in w)/len(w)))
    p=sorted(v for v in A if v>.01);p=p[int(len(p)*.9)];AM[s]=[round(min(1,v/p)**.75,3) if v/p>.06 else 0 for v in A]
open('../../kata.js','w').write('window.KATA='+json.dumps(K,ensure_ascii=False)+f';\nwindow.DURASI={DUR:.4f};\nwindow.AMPL='+json.dumps(AM)+';\n')
for i,p in enumerate(P):print(i,L[i][0],p,round(G[i],1),L[i][2][:14])
print('durasi',DUR)
