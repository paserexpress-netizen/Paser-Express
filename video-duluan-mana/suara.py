"""Duluan Mana?: memotong rekaman Citra dan Alvar per kalimat, lalu membuat kata.js"""
import subprocess,re,json,os,math,struct
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/assets/audio')
# (penutur, jeda sebelum kalimat, kata awal akhir di rekaman mentah[, berkas])
L=[('C',.18,'Adu .08 .24|cepat! .36 .96'),
('C',.1,'Kamu 1.12 1.44|atau 1.52 1.72|Alvar, 1.76 2.32|siapa 2.48 2.72|duluan 2.76 3.04|buka 3.12 3.28|website 3.36 3.6|Paser 3.64 3.84|Express? 3.92 4.6'),
('A',.1,'Jelas .08 .56|aku! .8 1.16'),
('C',.16,'Buka 4.953 5.12|browser 5.28 5.44|HP-mu, 5.52 6.16|kita 6.24 6.32|ketik 6.4 6.56|bareng! 6.64 7.24'),
('C',.26,'Paser 7.604 8.364|Express 8.484 9.244|titik 9.364 9.604|web 9.684 10.084|titik 10.164 10.484|id! 10.564 11.164'),
('A',.12,'Sudah! 1.573 2.04|Enter! 2.16 2.52'),
('A',.5,'Lho, 2.96 3.36|kok 3.52 3.68|nyasar? 3.76 4.36'),
('C',.16,'Kurang 11.844 12.004|satu 12.084 12.324|huruf, 12.404 12.937|Var! 13.071 13.404|Express, 13.604 14.364|S-nya 14.484 14.644|dua! 14.804 15.324'),
('A',.12,'Pantas! 4.88 5.8|Tambah 5.92 6.16|satu 6.2 6.4|S! 6.8 7.12'),
('C',.3,'Nah, 16.057 16.617|kebuka! 16.671 17.284|Putar 17.444 17.684|kotanya, 17.724 18.364|langsung 18.484 18.804|lihat 18.884 19.044|jadwal 19.124 19.444|dan 19.524 19.604|jalurnya. 19.684 20.364'),
('C',.16,'Sudah 20.644 20.804|cocok? 20.884 21.404|Tekan 21.524 21.764|Pesan 21.924 22.164|kursi! 22.204 22.804'),
('A',.42,'Kursinya 7.36 7.84|bisa 7.88 8|pilih 8.08 8.24|sendiri! 8.32 9.1'),
('C',.16,'Kirim 23.044 23.284|ke 23.324 23.364|admin, 23.444 24.004|tunggu 24.084 24.244|dikonfirmasi. 24.324 25.324'),
('C',.22,'Kamu 25.604 25.764|sampai 25.844 26.044|duluan? 26.084 26.724|Tulis 26.884 27.124|SAMPAI 27.244 27.484|di 27.524 27.604|komentar! 27.644 28.32'),
('C',.4,'Travel? .081 .801','C2'),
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
    V=1.0 if i>13 or i==4 else 1.15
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
buat(range(len(L)),'vo-duluan.mp3');AM={}
for s in 'AC':
    buat([i for i in range(len(L)) if L[i][0]==s],'/tmp/amp.wav');raw=subprocess.run(['ffmpeg','-v','error','-i','/tmp/amp.wav','-ac','1','-ar','12000','-f','f32le','-'],capture_output=True).stdout
    x=struct.unpack(f'{len(raw)//4}f',raw);A=[]
    for i in range(int(DUR*30)+1):
        w=x[max(0,i*400-240):i*400+260] or [0];A.append(math.sqrt(sum(v*v for v in w)/len(w)))
    p=sorted(v for v in A if v>.01);p=p[int(len(p)*.9)];AM[s]=[round(min(1,v/p)**.75,3) if v/p>.06 else 0 for v in A]
open('../../kata.js','w').write('window.KATA='+json.dumps(K,ensure_ascii=False)+f';\nwindow.DURASI={DUR:.4f};\nwindow.AMPL='+json.dumps(AM)+';\n')
for i,p in enumerate(P):print(i,L[i][0],p,round(G[i],1),L[i][2][:14])
print('durasi',DUR)
