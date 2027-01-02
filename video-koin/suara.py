"""Koin dari Mana?: memotong rekaman Citra dan Alvar per kalimat, lalu membuat kata.js"""
import subprocess,re,json,os,math,struct
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/assets/audio')
# (penutur, jeda sebelum kalimat, kata awal akhir di rekaman mentah[, berkas])
L=[('A',.34,'Aduh! .067 .52|Koin .72 .88|dari .96 1.12|mana 1.2 1.44|ini? 1.52 1.72'),
('C',.1,'Itu 1.12 1.32|koin 1.36 1.6|Paser 1.64 1.92|Express, 2 2.52|Var! 2.56 3.04|Bonus 3.2 3.6|buat 3.68 3.76|pelanggan! 3.84 4.427'),
('A',.08,'Hah? 2.32 2.68|Naik 2.88 3.04|travel 3.12 3.44|dapat 3.48 3.76|koin? 3.8 4.2'),
('C',.1,'Iya! 5.6 6.16|Sekarang 6.32 6.88|ada 6.96 7.04|akun 7.08 7.2|pelanggan! 7.28 7.968'),
('C',.2,'Buka 8.52 8.72|websitenya, 8.84 9.6|tekan 9.68 9.92|Akun, 10.04 10.64|lalu 10.72 10.88|daftar 10.96 11.36|pakai 11.44 11.56|nomor 11.6 11.76|WhatsApp. 11.84 12.32'),
('C',.16,'Kirim 12.784 12.96|kodenya 13.04 13.36|ke 13.4 13.44|admin. 13.52 14.08|Disetujui, 14.24 15.08|akunmu 15.2 15.68|langsung 15.76 16.08|aktif! 16.16 16.64'),
('A',.22,'Wah, 4.72 5.28|tiketku 5.44 5.84|ada 5.92 6|di 6.04 6.08|sini 6.16 6.32|semua! 6.44 6.84'),
('C',.14,'Paketmu 17.192 17.6|juga! 17.68 18.32|Cek 18.48 18.64|resi, 18.8 19.28|lihat 19.36 19.52|fotonya. 19.6 20.08'),
('A',.2,'Terus, 7.36 7.8|koinnya 7.92 8.24|masuk 8.32 8.48|kapan? 8.52 8.92'),
('C',.14,'Setelah 20.64 20.88|lunas 20.96 21.28|dan 21.32 21.36|selesai, 21.44 22.16|bonusnya 22.24 22.8|masuk 22.88 23.12|sendiri. 23.24 23.88'),
('C',.3,'Mau 24.224 24.32|nambah? 24.36 24.96|Top 25.12 25.28|up 25.36 25.52|lewat 25.56 25.76|QRIS. 25.84 26.44'),
('C',.3,'Lalu 26.72 27.04|pakai 27.2 27.52|untuk 27.6 27.76|bayar 27.84 28|perjalanan, 28.08 28.88|atau 29.04 29.28|ongkir 29.36 29.6|paket. 29.68 30.28'),
('A',.14,'Satu 9.44 9.68|saldo, 9.76 10.32|bisa 10.4 10.64|buat 10.72 10.8|semuanya! 10.88 11.7'),
('C',.24,'Kamu 30.56 30.72|tim 30.8 30.96|travel, 31.04 31.76|atau 31.92 32.24|tim 32.32 32.48|paket? 32.56 33.2|Tulis 33.24 33.44|di 33.52 33.56|komentar! 33.6 34.3'),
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
    V=1.0 if i>13 else 1.1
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
buat(range(len(L)),'vo-koin.mp3');AM={}
for s in 'AC':
    buat([i for i in range(len(L)) if L[i][0]==s],'/tmp/amp.wav');raw=subprocess.run(['ffmpeg','-v','error','-i','/tmp/amp.wav','-ac','1','-ar','12000','-f','f32le','-'],capture_output=True).stdout
    x=struct.unpack(f'{len(raw)//4}f',raw);A=[]
    for i in range(int(DUR*30)+1):
        w=x[max(0,i*400-240):i*400+260] or [0];A.append(math.sqrt(sum(v*v for v in w)/len(w)))
    p=sorted(v for v in A if v>.01);p=p[int(len(p)*.9)];AM[s]=[round(min(1,v/p)**.75,3) if v/p>.06 else 0 for v in A]
open('../../kata.js','w').write('window.KATA='+json.dumps(K,ensure_ascii=False)+f';\nwindow.DURASI={DUR:.4f};\nwindow.AMPL='+json.dumps(AM)+';\n')
for i,p in enumerate(P):print(i,L[i][0],p,round(G[i],1),L[i][2][:14])
print('durasi',DUR)
