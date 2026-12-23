"""Radio Ajaib: memotong rekaman Alvar & Citra per kalimat, menempatkannya, lalu membuat kata.js"""
import subprocess,re,json,os,math,struct
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/assets/audio')
V=1.1   # tempo bicara
# (penutur, detik awal kata pertama, detik akhir kata terakhir, jeda sebelum kalimat, kata=awal-akhir di rekaman mentah)
L=[('A',.45,'Halo .08 .32|Balikpapan! .4 1.16|Di 1.28 1.36|sini, 1.44 1.92|Radio 2.08 2.48|Paser 2.64 2.96|Express! 3.04 3.72'),
('C',.12,'Yang .08 .24|mau .32 .44|ke .48 .56|Grogot, .64 1.28|jangan 1.36 1.52|ganti 1.6 1.84|saluran, 1.92 2.28|ya! 2.32 2.613'),
('A',.55,'Yah... 4.16 4.8|diganti. 4.88 5.92'),
('C',.5,'Ke 3.168 3.2|Grogot 3.28 3.68|itu, 3.96 4.32|lewat 4.4 4.64|mana 4.8 4.96|sih? 5.04 5.257'),
('A',.14,'Nyeberang 6.152 6.4|dulu 6.48 6.64|naik 6.68 6.88|speed, 7.04 7.32|Semayang 7.44 7.92|ke 7.96 8|Penajam. 8.08 8.84|Di 8.88 8.96|sana, 9 9.44|mobil 9.52 9.68|kami 9.76 10|sudah 10.04 10.24|menunggu. 10.32 10.88'),
('C',1.25,'Perhatian. 5.68 6.6|Penumpang 6.8 7.2|tujuan 7.28 7.6|Grogot, 7.68 8.28|silakan 8.4 8.72|menunggu... 8.8 9.52|di 9.68 9.76|rumah 9.84 10|masing-masing. 10.08 10.88'),
('A',.2,'Loh? 11.107 11.48|Nggak 11.52 11.68|ke 11.72 11.76|terminal? 11.84 12.48'),
('C',.12,'Nggak 11.12 11.28|perlu. 11.44 12.2|Kami 12.32 12.48|yang 12.56 12.64|jemput! 12.72 13.32'),
('A',.55,'Ke 12.712 12.72|Semayang 12.84 13.2|membeli 13.28 13.6|roti... 13.68 14.487'),
('C',.06,'Cakep! 14.009 14.4'),
('A',.15,'Rotinya 14.56 14.96|habis, 15.12 15.653|tinggal 15.707 15.84|kardusnya! 15.92 16.975'),
('C',.08,'Yah, 14.56 15.067|kasihan! 15.173 16.16'),
('A',.22,'Janji 17.185 17.28|jemput, 17.36 17.96|kami 18 18.24|tepati. 18.32 19|Tinggal 19.04 19.28|duduk, 19.36 19.92|sampai 20 20.4|tujuannya! 20.48 21.295'),
('C',.55,'Resep 16.4 16.64|hari 16.72 16.88|ini! 16.96 17.44|Duduk, 17.6 18.16|tidur, 18.24 18.907|sampai! 19.013 19.52'),
('A',.6,'Berita 21.425 21.6|terkini! 21.68 22.28|Oleh-oleh 22.32 22.72|habis, 22.84 23.333|sebelum 23.387 23.6|dibuka! 23.68 24.2'),
('C',.95,'Semua 19.872 20.08|saluran, 20.2 20.84|tujuannya 20.96 21.44|satu. 21.48 22.16'),
('C',.28,'Travel? .081 .801','C2'),
('A',.1,'Ingatnya... .16 .88|Paser 1.04 1.44|Express! 1.52 2.4','A2'),
('C',.3,'Simple. 1.441 1.881|On 2.081 2.241|time. 2.321 2.921|Professional. 3.041 4.081','C2')]
SRC={'A':'vo-alvar-mentah.mp3','C':'vo-citra-mentah.mp3','A2':'vo-alvar-penutup.mp3','C2':'vo-citra-penutup.mp3'};SK=list(SRC);BR=[x[3] if len(x)>3 else x[0] for x in L]   # BR = berkas sumber tiap kalimat
def hening(f):
    r=subprocess.run(['ffmpeg','-i',f,'-af','silencedetect=n=-36dB:d=0.07','-f','null','-'],capture_output=True,text=True).stderr
    a=[float(x) for x in re.findall(r'silence_start: (-?[\d.]+)',r)];b=[float(x) for x in re.findall(r'silence_end: ([\d.]+)',r)]
    return list(zip(a,b+[1e9]*(len(a)-len(b))))
HN={k:hening(f) for k,f in SRC.items()}
T=0;K=[];F=[];P=[]
for i,(s,jeda,w,*_) in enumerate(L):
    V=1.0 if i>=16 else 1.1
    W=[(x.rsplit(' ',2)) for x in w.split('|')];W=[(a,float(b),float(c)) for a,b,c in W]
    a,b=W[0][1],W[-1][2];h=HN[BR[i]]
    ea=[y for x,y in h if a-.35<y<a+.3];xb=[x for x,y in h if W[-1][1]+.12<x<b+.25]
    a2=max(0,min(ea,key=lambda y:abs(y-a))-.04) if ea else max(0,a-.02)
    b2=max(xb)+.07 if xb else b+.03
    T+=jeda;P.append((round(a2,3),round(b2,3),round(T,3)))
    for (x,p,q) in W:K.append(dict(t0=round(T+max(0,p-a2)/V,3),t1=round(T+(min(q,b2)-a2)/V,3),w=x,g=i,s=s))
    d=(b2-a2)/V;ms=int(T*1000);pa=",highpass=f=420,lowpass=f=3600,acompressor=threshold=-20dB:ratio=4:makeup=2,aecho=0.8:0.5:90|170:0.22|0.12" if i==5 else ''
    F.append(f"[{SK.index(BR[i])}:a]atrim={a2}:{b2},asetpts=PTS-STARTPTS,aresample=44100,atempo={V},afade=t=in:d=0.012,afade=t=out:st={d-.04:.3f}:d=0.04{pa},volume=@V{i}@,adelay={ms}|{ms}[s{i}]");T+=d
DUR=math.ceil((T+3.1)*30)/30
def rms(i):
    s=BR[i];a,b,_=P[i];
    m=re.findall(r'mean_volume: ([-\d.]+)',subprocess.run(['ffmpeg','-ss',str(a),'-to',str(b),'-i',SRC[s],'-af','volumedetect','-f','null','-'],capture_output=True,text=True).stderr);return float(m[0])
G=[rms(i) for i in range(len(L))];md=sorted(G)[len(G)//2]
F=[f.replace(f'@V{i}@',f'{max(-5,min(6,(md-G[i])*.8)):.2f}dB') for i,f in enumerate(F)]
def buat(idx,o):subprocess.run(['ffmpeg','-y','-v','error',*[y for k in SK for y in('-i',SRC[k])],'-filter_complex',';'.join(F[i] for i in idx)+';'+''.join(f'[s{i}]' for i in idx)+f'amix=inputs={len(idx)}:normalize=0,apad=whole_dur={DUR},atrim=0:{DUR}[o]','-map','[o]','-ac','1']+(['-b:a','192k'] if o.endswith('mp3') else [])+[o],check=True)
buat(range(len(L)),'vo-radio.mp3');AM={}
for s in 'AC':
    buat([i for i in range(len(L)) if L[i][0]==s],'/tmp/amp.wav');raw=subprocess.run(['ffmpeg','-v','error','-i','/tmp/amp.wav','-ac','1','-ar','12000','-f','f32le','-'],capture_output=True).stdout
    x=struct.unpack(f'{len(raw)//4}f',raw);A=[]
    for i in range(int(DUR*30)+1):
        w=x[max(0,i*400-240):i*400+260] or [0];A.append(math.sqrt(sum(v*v for v in w)/len(w)))
    p=sorted(v for v in A if v>.01);p=p[int(len(p)*.9)];AM[s]=[round(min(1,v/p)**.75,3) if v/p>.06 else 0 for v in A]
open('../../kata.js','w').write('window.KATA='+json.dumps(K,ensure_ascii=False)+f';\nwindow.DURASI={DUR:.4f};\nwindow.AMPL='+json.dumps(AM)+';\n')
for i,p in enumerate(P):print(i,L[i][0],p,round(G[i],1),L[i][2][:14])
print('durasi',DUR)
