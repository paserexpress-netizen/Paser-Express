"""Enam Pintu: memotong rekaman Citra (pembawa acara) dan Alvar (pembuka pintu) per kalimat, lalu membuat kata.js"""
import subprocess,re,json,os,math,struct
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/assets/audio')
# (penutur, jeda sebelum kalimat, kata awal akhir di rekaman mentah[, berkas])
L=[('C',.2,'Enam 1.36 1.4|pintu, 1.44 1.96|empat 2.08 2.32|belas 2.4 2.56|jadwal! 2.64 3.28|Kotamu 3.44 3.84|di 3.88 3.92|pintu 3.96 4.12|berapa? 4.16 4.76'),
('C',.16,'Kalau 5.16 5.19|kotamu 5.2 5.52|muncul, 5.56 6.12|tahan 6.24 6.48|layarnya! 6.56 7.24'),
('A',.22,'Pintu 1.03 1.08|satu! 1.12 1.56|Buka! 1.68 2.16'),
('C',.22,'Tanah 7.62 7.72|Grogot! 7.76 8.4|Jam 8.56 8.64|sembilan 8.72 8.96|pagi, 9.04 9.48|ke 9.6 9.64|Balikpapan, 9.68 10.36|Samarinda, 10.48 11.04|atau 11.12 11.32|Penajam! 11.36 12.04'),
('C',.2,'Malamnya, 12.4 13.083|jam 13.123 13.203|delapan 13.283 13.603|ke 13.683 13.763|Banjarmasin. 13.843 14.856|Jam 14.91 14.963|sembilan, 15.043 15.563|ke 15.683 15.723|Balikpapan 15.763 16.323|dan 16.403 16.483|Samarinda! 16.563 17.323'),
('A',.4,'Pintu 2.44 2.56|dua, 2.64 2.92|Balikpapan! 3.04 3.8|Pulang 3.92 4.08|ke 4.12 4.16|Grogot, 4.24 4.72|jam 4.8 4.96|satu 5.04 5.2|siang, 5.36 5.68|atau 5.76 6.08|jam 6.16 6.32|lima 6.4 6.56|sore! 6.64 7.04'),
('C',.2,'Ke 17.6 17.62|Batu 17.644 17.764|Kajang? 17.844 18.617|Jam 18.671 18.724|dua 18.764 18.884|belas, 18.964 19.444|atau 19.524 19.844|jam 19.924 20.004|satu 20.084 20.164|siang! 20.324 20.804'),
('A',.4,'Pintu 7.36 7.44|tiga, 7.52 7.88|Samarinda! 8 8.84|Jam 8.88 8.96|satu 9.04 9.2|siang, 9.28 9.68|ke 9.76 9.84|Grogot! 9.88 10.36'),
('C',.4,'Pintu 21.12 21.204|empat, 21.284 21.737|Banjarmasin! 21.791 22.777|Jam 22.831 22.884|delapan 22.924 23.124|malam, 23.204 23.604|ke 23.684 23.764|Grogot! 23.844 24.484'),
('A',.4,'Pintu 10.6 10.76|lima, 10.8 11.2|Penajam! 11.28 11.96|Jam 12 12.16|dua 12.24 12.4|siang, 12.48 12.84|ke 12.88 12.96|Grogot! 13.04 13.52'),
('C',.4,'Pintu 24.68 24.844|enam, 24.884 25.324|rute 25.444 25.684|baru! 25.924 26.244|Batu 26.324 26.564|Kajang! 26.604 27.244'),
('C',.16,'Ke 27.45 27.5|Penajam, 27.524 28.244|siang 28.324 28.564|dan 28.644 28.724|sore. 28.804 29.324|Ke 29.364 29.404|Balikpapan 29.444 29.924|dan 30.004 30.084|Samarinda, 30.124 30.844|pagi 30.964 31.284|dan 31.364 31.444|malam! 31.564 32.004'),
('A',.4,'Waduh, 13.8 14.4|banyak 14.56 14.88|banget! 14.96 15.52'),
('A',.2,'Kalau 15.84 16|penumpangnya 16.08 16.48|cuma 16.56 16.72|aku? 16.8 17.36'),
('C',.2,'Satu 32.26 32.444|kursi 32.484 32.804|pun, 32.884 33.284|tetap 33.364 33.524|berangkat! 33.604 34.204'),
('C',.55,'Ini 34.42 34.564|semua 34.684 34.964|jadwalnya. 35.044 35.897|Screenshot 35.95 36.164|sekarang! 36.244 36.804'),
('C',1.9,'Jadi, 37.06 37.631|kotamu 37.657 38.004|di 38.044 38.084|pintu 38.124 38.324|berapa? 38.644 39.004|Tulis 39.044 39.284|nomornya 39.364 39.604|di 39.644 39.684|komentar! 39.764 40.38'),
('C',.9,'Travel? .081 .801','C2'),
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
    V=1.0 if i>16 else 1.24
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
buat(range(len(L)),'vo-pintu.mp3');AM={}
for s in 'AC':
    buat([i for i in range(len(L)) if L[i][0]==s],'/tmp/amp.wav');raw=subprocess.run(['ffmpeg','-v','error','-i','/tmp/amp.wav','-ac','1','-ar','12000','-f','f32le','-'],capture_output=True).stdout
    x=struct.unpack(f'{len(raw)//4}f',raw);A=[]
    for i in range(int(DUR*30)+1):
        w=x[max(0,i*400-240):i*400+260] or [0];A.append(math.sqrt(sum(v*v for v in w)/len(w)))
    p=sorted(v for v in A if v>.01);p=p[int(len(p)*.9)];AM[s]=[round(min(1,v/p)**.75,3) if v/p>.06 else 0 for v in A]
open('../../kata.js','w').write('window.KATA='+json.dumps(K,ensure_ascii=False)+f';\nwindow.DURASI={DUR:.4f};\nwindow.AMPL='+json.dumps(AM)+';\n')
for i,p in enumerate(P):print(i,L[i][0],p,round(G[i],1),L[i][2][:14])
print('durasi',DUR)
