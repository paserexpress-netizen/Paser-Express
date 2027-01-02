"""Tebak Kota: memotong rekaman Citra (pemandu kuis) dan Alvar (peserta) per kalimat, menempatkannya, lalu membuat kata.js"""
import subprocess,re,json,os,math,struct
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/assets/audio')
# (penutur, detik awal kata pertama, detik akhir kata terakhir, jeda sebelum kalimat, kata=awal-akhir di rekaman mentah)
L=[('C',.3,'Tebak 1.093 1.2|kota! 1.24 1.68|Siap? 1.84 2.4'),
('A',.04,'Siap! .96 1.42'),
('C',.32,'Satu! 2.64 3.147|Masjid 3.28 3.52|agung, 3.6 4.04|dekat 4.16 4.32|Sungai 4.4 4.56|Kandilo! 4.6 5.24'),
('A',.12,'Tanah 1.748 1.84|Grogot! 1.92 2.6|Kampung 2.72 2.96|saya 3.04 3.36|itu! 3.52 3.84'),
('C',.05,'Betul! 5.36 6.18'),
('C',.32,'Dua! 6.4 6.8|Jembatan 6.96 7.28|besar, 7.36 7.84|kabelnya 7.92 8.32|banyak! 8.4 8.96'),
('A',.12,'Jemuran 4.074 4.48|tetangga! 4.6 5.4'),
('C',.42,'Jembatan 9.121 9.601|Pulau 9.641 9.841|Balang, 10.001 10.481|Var! 10.561 11.141'),
('C',.32,'Tiga! 11.272 11.681|Kota 11.841 12.001|minyak, 12.081 12.481|pantainya 12.561 12.961|ramai! 13.121 13.721'),
('A',.08,'Balikpapan! 5.742 6.52'),
('C',.42,'Empat! 14.059 14.361|Sungai 14.401 14.641|Mahakam, 14.721 15.241|ada 15.361 15.441|Islamic 15.521 15.841|Center! 16.081 16.441'),
('A',.08,'Samarinda! 6.713 7.56|Gampang! 7.68 8.48'),
('C',.36,'Soal 16.641 16.801|terakhir! 16.881 17.481|Ke 17.601 17.681|semua 17.761 17.921|kota 18.001 18.161|itu, 18.241 18.761|naik 18.881 19.041|apa? 19.121 19.561'),
('A',.22,'Naik... 8.86 9.307|pangkat? 9.333 9.88'),
('C',.42,'Naik 19.889 20.001|Paser 20.081 20.321|Express, 20.401 21.001|Var! 21.041 21.561'),
('A',.08,'Oh 10.08 10.24|iya! 10.4 10.96|Dijemput 11.04 11.36|di 11.4 11.44|rumah, 11.52 11.96|diantar 12.08 12.56|sampai 12.64 12.8|tujuan! 12.88 13.6'),
('C',.3,'Kotamu 21.734 22.001|yang 22.081 22.161|mana? 22.401 22.681|Tulis 22.721 22.961|di 23.001 23.041|komentar! 23.121 23.841'),
('C',.4,'Travel? .081 .801','C2'),
('A',.08,'Ingatnya... .16 .88|Paser 1.04 1.44|Express! 1.52 2.4','A2'),
('C',.22,'Simple. 1.441 1.881|On 2.081 2.241|time. 2.321 2.921|Professional. 3.041 4.081','C2')]
SRC={'A':'vo-alvar-mentah.mp3','C':'vo-citra-mentah.mp3','A2':'vo-alvar-penutup.mp3','C2':'vo-citra-penutup.mp3'};SK=list(SRC);BR=[x[3] if len(x)>3 else x[0] for x in L]   # BR = berkas sumber tiap kalimat
def hening(f):
    r=subprocess.run(['ffmpeg','-i',f,'-af','silencedetect=n=-36dB:d=0.07','-f','null','-'],capture_output=True,text=True).stderr
    a=[float(x) for x in re.findall(r'silence_start: (-?[\d.]+)',r)];b=[float(x) for x in re.findall(r'silence_end: ([\d.]+)',r)]
    return list(zip(a,b+[1e9]*(len(a)-len(b))))
HN={k:hening(f) for k,f in SRC.items()}
T=0;K=[];F=[];P=[]
for i,(s,jeda,w,*_) in enumerate(L):
    V=1.0 if i>16 else 1.07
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
buat(range(len(L)),'vo-tebak-kota.mp3');AM={}
for s in 'AC':
    buat([i for i in range(len(L)) if L[i][0]==s],'/tmp/amp.wav');raw=subprocess.run(['ffmpeg','-v','error','-i','/tmp/amp.wav','-ac','1','-ar','12000','-f','f32le','-'],capture_output=True).stdout
    x=struct.unpack(f'{len(raw)//4}f',raw);A=[]
    for i in range(int(DUR*30)+1):
        w=x[max(0,i*400-240):i*400+260] or [0];A.append(math.sqrt(sum(v*v for v in w)/len(w)))
    p=sorted(v for v in A if v>.01);p=p[int(len(p)*.9)];AM[s]=[round(min(1,v/p)**.75,3) if v/p>.06 else 0 for v in A]
open('../../kata.js','w').write('window.KATA='+json.dumps(K,ensure_ascii=False)+f';\nwindow.DURASI={DUR:.4f};\nwindow.AMPL='+json.dumps(AM)+';\n')
for i,p in enumerate(P):print(i,L[i][0],p,round(G[i],1),L[i][2][:14])
print('durasi',DUR)
