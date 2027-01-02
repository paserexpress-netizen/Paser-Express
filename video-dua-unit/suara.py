"""Dua Unit Siap Jalan: menyusun tanya jawab Kalandra (K) & Citra (C), lalu membuat kata.js"""
import subprocess,json,os,math
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/assets/audio')
B=['vo-kalandra-mentah.mp3','vo-citra-mentah.mp3','vo-kalandra-penutup.mp3','vo-citra-penutup.mp3'];VOL=['0dB','0dB','2dB','1dB']
# (sumber, awal, akhir, jeda sebelum, kata=awal-akhir)
L=[(0,1.1,3.26,.2,'Cess! 1.14 1.58|Dua 1.69 1.92|unit, 1.98 2.36|siap 2.46 2.72|jalan! 2.76 3.15'),
(1,.98,3.74,.2,'Innova 1.04 1.36|Reborn. 1.42 1.96|Silver, 2.25 2.84|dan 3 3.12|white. 3.2 3.63'),
(0,3.44,5.2,.32,'Dari 3.5 3.68|Samarinda, 3.72 4.4|jam 4.5 4.64|berapa? 4.7 5.1'),
(1,3.98,6.37,.2,'Jam 4.05 4.24|dua 4.3 4.48|siang, 4.54 5|dan 5.13 5.36|jam 5.46 5.6|lima 5.66 5.84|sore. 5.9 6.26'),
(0,5.4,6.67,.42,'Kalau 5.46 5.76|dari 5.82 6|Balikpapan? 6.06 6.56'),
(1,6.6,9.12,.2,'Jam 6.66 6.8|empat 6.86 7.08|sore, 7.12 7.6|dan 7.72 8|jam 8.06 8.24|sembilan 8.3 8.56|malam. 8.62 9.02'),
(0,6.91,8.41,.42,'Lewat 6.97 7.28|mana, 7.34 7.72|cess? 7.76 8.3'),
(1,9.33,11.81,.2,'Via 9.39 9.6|tol, 9.76 10.1|Pulau 10.26 10.48|Balang, 10.54 11.04|dan 11.12 11.24|ferry. 11.34 11.71'),
(0,8.6,9.43,.75,'Masih 8.66 8.84|muat 8.88 9.12|kah? 9.16 9.33'),
(1,12.03,15.07,.2,'Masih 12.08 12.36|muat 12.42 12.58|sembilan 12.64 12.98|orang. 13.08 13.6|Kursi 13.76 14.04|depan 14.08 14.26|tersedia! 14.32 14.96'),
(0,9.6,13.13,.22,'Wih, 9.66 10.32|kursi 10.38 10.68|depan! 10.72 10.91|Rebutan 11.1 12.0|sudah, 12.04 12.5|cess! 12.56 13.02'),
(1,15.29,17.16,.35,'Chat 15.34 15.52|sekarang, 15.58 16.2|sebelum 16.3 16.56|penuh. 16.62 17.06'),
(3,.03,.86,.4,'Travel? .081 .801'),
(2,24.67,26.53,.08,'Ingatnya... 24.71 25.37|Paser 25.56 25.84|Express! 25.92 26.48'),
(3,1.4,4.16,.25,'Simple. 1.441 2.1|On 2.3 2.42|time. 2.46 2.95|Professional. 3.15 4.08')]
T=0;K=[];F=[]
for i,(s,a,b,j,w) in enumerate(L):
    T+=j;d=b-a
    for x in w.split('|'):q,p,r=x.rsplit(' ',2);K.append(dict(t0=round(T+float(p)-a,3),t1=round(T+float(r)-a,3),w=q,g=i,s='CA'[s%2==0]))
    F.append(f'[{s}:a]atrim={a}:{b},asetpts=PTS-STARTPTS,volume={VOL[s]},aresample=44100,aformat=channel_layouts=mono,afade=t=in:d=0.012,afade=t=out:st={d-.04:.3f}:d=0.04,adelay={int(T*1000)}[s{i}]');T+=d
DUR=math.ceil((T+3.1)*30)/30
c=['ffmpeg','-nostdin','-y','-v','error']
for b in B:c+=['-i',b]
subprocess.run(c+['-filter_complex',';'.join(F)+';'+''.join(f'[s{i}]' for i in range(len(L)))+f'amix=inputs={len(L)}:normalize=0,apad=whole_dur={DUR},atrim=0:{DUR}[o]','-map','[o]','-ac','1','-b:a','192k','vo-dua-unit.mp3'],check=True)
open('../../kata.js','w').write('window.KATA='+json.dumps(K,ensure_ascii=False)+f';\nwindow.DURASI={DUR:.4f};\n');print(DUR,[(k['w'],k['t0']) for i,k in enumerate(K) if i==0 or K[i-1]['g']!=k['g']])
