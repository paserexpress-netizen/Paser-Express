"""Berangkat Lagi, Cess: memotong rekaman narator per kalimat, menempatkannya, lalu membuat kata.js"""
import subprocess,json,os,math
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/assets/audio')
# (awal, akhir potongan di rekaman mentah, jeda sebelum kalimat, kata=awal-akhir)
L=[(.08,2.17,.22,'Cess! .145 .68|Berangkat .8 1.2|lagi 1.28 1.6|kita! 1.64 2.12'),
(2.33,5.32,.22,'Habis 2.39 2.56|hujan? 2.64 3.13|Tetap 3.37 3.76|gas! 3.84 4.4|Bismillah 4.48 4.8|dulu. 4.88 5.27'),
(5.46,7.38,.22,'Langsung 5.52 5.95|dari 6 6.12|loket 6.2 6.45|Paser 6.5 6.72|Express. 6.8 7.32'),
(7.53,11.78,.25,'Nih, 7.59 8.04|satu 8.16 8.4|unit 8.48 8.72|Innova 8.8 9.04|Reborn 9.12 9.4|silver. 9.48 10.04|Ganteng 10.27 10.6|behimat, 10.7 11.2|cess! 11.3 11.72'),
(2.28,4.0,.22,'Masya 2.36 2.84|Allah! 2.92 3.85'),
(11.9,14.4,.25,'Tujuannya? 11.95 12.52|Balikpapan, 12.72 13.5|Samarinda! 13.55 14.35'),
(14.54,17.0,.28,'Kursinya? 14.6 15.07|Full! 15.34 15.9|Ndak 16 16.12|ada 16.16 16.32|sisa! 16.4 16.95'),
(.02,4.24,.24,'Kalau .11 .45|bagasinya? .5 1.24|Full 1.56 1.85|jua! 1.92 2.53|Padat 2.74 3.04|behimat, 3.12 3.65|cess! 3.74 4.12'),
(17.14,20.58,.35,'Alhamdulillah. 17.2 18.43|Makasih 18.62 19.02|lah, 19.1 19.36|bubuhan 19.42 19.68|yang 19.72 19.78|sudah 19.84 20.02|percaya. 20.1 20.53'),
(20.76,23.87,.32,'Ikam 20.8 21.04|kapan 21.1 21.36|ikut? 21.42 21.75|Chat 21.97 22.16|dulu, 22.2 22.6|sebelum 22.75 23.04|full 23.12 23.32|lagi! 23.4 23.82'),
(23.98,26.53,.4,'Travel? 24.03 24.5|Ingatnya... 24.71 25.37|Paser 25.56 25.84|Express! 25.92 26.48'),
(26.65,28.93,.25,'Simple. 26.7 27.24|On 27.46 27.58|time. 27.64 27.99|Professional. 28.18 28.87')]
# kalimat dari rekaman terpisah: posisi di L -> (nomor g, sumber, volume); nomor g kalimat lain tetap
TAMBAH={4:(11,'2:a','-1dB'),7:(10,'1:a','-2dB')}
T=0;K=[];F=[]
for i,(a,b,j,w) in enumerate(L):
    g,src,vol=TAMBAH.get(i,(i-sum(k<i for k in TAMBAH),'0:a','0dB'))
    T+=j;d=b-a
    for x in w.split('|'):q,p,r=x.rsplit(' ',2);K.append(dict(t0=round(T+float(p)-a,3),t1=round(T+float(r)-a,3),w=q,g=g,s='N'))
    F.append(f'[{src}]atrim={a}:{b},asetpts=PTS-STARTPTS,volume={vol},aresample=44100,afade=t=in:d=0.012,afade=t=out:st={d-.04:.3f}:d=0.04,adelay={int(T*1000)}[s{i}]');T+=d
DUR=math.ceil((T+3.1)*30)/30
subprocess.run(['ffmpeg','-nostdin','-y','-v','error','-i','vo-mentah.mp3','-i','vo-bagasi.mp3','-i','vo-masyaallah.mp3','-filter_complex',';'.join(F)+';'+''.join(f'[s{i}]' for i in range(len(L)))+f'amix=inputs={len(L)}:normalize=0,apad=whole_dur={DUR},atrim=0:{DUR}[o]','-map','[o]','-ac','1','-b:a','192k','vo-cess.mp3'],check=True)
open('../../kata.js','w').write('window.KATA='+json.dumps(K,ensure_ascii=False)+f';\nwindow.DURASI={DUR:.4f};\n');print(DUR,[(k['w'],k['t0']) for i,k in enumerate(K) if i==0 or K[i-1]['g']!=k['g']])
