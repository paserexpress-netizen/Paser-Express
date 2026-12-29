"""Apa Itu Charter, Cess: memotong rekaman narator per kalimat, menempatkannya, lalu membuat kata.js"""
import subprocess,json,os,math
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/assets/audio')
# (sumber, awal, akhir, jeda sebelum, kata=awal-akhir di rekaman mentah)
L=[(0,.03,3.02,.12,'Cess! .097 .56|Masih .737 .977|gelap, 1.097 1.52|dua 1.777 1.937|Innova 1.977 2.337|sudah 2.377 2.577|siap. 2.657 3.0'),
(0,3.25,4.0,.14,'Mau 3.297 3.377|ke 3.417 3.457|mana 3.537 3.777|nah? 3.857 3.98'),
(0,4.25,6.4,.2,'Dari 4.338 4.498|Batu 4.538 4.738|Kajang, 4.818 5.418|ke 5.458 5.538|Balikpapan! 5.618 6.36'),
(0,6.55,9.02,.18,'Ini 6.658 6.818|charter, 6.898 7.538|dua 7.698 7.898|unit 8.018 8.258|sekaligus! 8.338 8.98'),
(0,9.28,10.33,.22,'Apa 9.378 9.698|itu 9.778 9.858|charter? 9.938 10.3'),
(0,10.59,12.09,.16,'Nah, 10.658 10.978|ikam 11.058 11.218|dengar 11.298 11.458|dulu. 11.538 12.05'),
(0,12.27,14.42,.24,'Kalau 12.32 12.538|reguler, 12.578 13.298|ikam 13.378 13.618|beli 13.698 13.818|kursi. 13.858 14.38'),
(0,14.54,16.32,.16,'Semobil 14.6 15.218|sama 15.298 15.458|penumpang 15.538 15.778|lain. 15.858 16.28'),
(0,16.46,19.86,.24,'Kalau 16.55 16.738|charter, 16.818 17.458|satu 17.538 17.698|mobil 17.778 18.098|full, 18.178 18.538|buat 18.658 18.818|bubuhan 18.858 19.138|ikam 19.218 19.378|aja! 19.458 19.82'),
(0,20.07,20.74,.3,'Sekarang 20.13 20.42|tebak! 20.45 20.7'),
(0,20.98,24.1,.18,'Rombongan 21.05 21.54|dua 21.62 21.74|belas 21.78 21.98|orang, 22.1 22.54|bawaannya 22.58 23.22|banyak 23.3 23.7|behimat. 23.78 24.05'),
(0,24.35,25.22,.16,'Perlu 24.42 24.58|berapa 24.7 24.82|mobil? 24.9 25.18'),
(0,25.45,27.6,2.75,'Dua, 25.52 26.14|cess! 26.18 26.7|Enam-enam. 26.82 27.55'),
(0,27.78,30.04,.16,'Duduknya 27.86 28.26|lega, 28.34 28.94|barangnya 28.98 29.3|muat 29.38 29.62|jua! 29.7 30.0'),
(0,30.22,32.44,.3,'Nyusun 30.3 30.586|bagasi 30.666 31.146|ada 31.226 31.306|ilmunya 31.386 31.706|jua 31.786 32.026|nah. 32.106 32.4'),
(0,32.58,33.88,.2,'Koper 32.666 32.906|berat 32.986 33.306|di 33.346 33.386|bawah. 33.466 33.84'),
(0,33.98,35.2,.3,'Yang 34.06 34.186|ringan 34.266 34.586|di 34.626 34.666|atas. 34.746 35.16'),
(0,35.36,36.32,.32,'Dompet 35.42 35.706|sama 35.786 35.946|obat? 36.026 36.28'),
(0,36.5,38.72,.22,'Jangan 36.58 36.826|masuk 36.906 37.066|bagasi, 37.186 37.7|pegang 37.8 38.026|sendiri 38.146 38.506|lah! 38.55 38.68'),
(0,38.9,41.22,.34,'Kalau 38.98 39.186|bubuhan 39.226 39.546|ikam 39.626 39.826|yang 39.866 39.946|charter, 40.026 40.56|mau 40.639 40.746|ke 40.786 40.826|mana? 40.906 41.18'),
(0,41.45,42.88,.2,'Tulis 41.519 41.706|di 41.746 41.786|komentar 41.826 42.266|lah, 42.3 42.44|cess! 42.48 42.82'),
(1,23.98,26.53,.5,'Travel? 24.03 24.5|Ingatnya... 24.71 25.37|Paser 25.56 25.84|Express! 25.92 26.48'),
(1,26.65,28.93,.25,'Simple. 26.7 27.24|On 27.46 27.58|time. 27.64 27.99|Professional. 28.18 28.87')]
T=0;K=[];F=[]
for i,(s,a,b,j,w) in enumerate(L):
    T+=j;d=b-a
    for x in w.split('|'):q,p,r=x.rsplit(' ',2);K.append(dict(t0=round(T+float(p)-a,3),t1=round(T+float(r)-a,3),w=q,g=i,s='N'))
    F.append(f'[{s}:a]atrim={a}:{b},asetpts=PTS-STARTPTS,aresample=44100,aformat=channel_layouts=mono,afade=t=in:d=0.012,afade=t=out:st={d-.04:.3f}:d=0.04,adelay={int(T*1000)}[s{i}]');T+=d
DUR=math.ceil((T+3.1)*30)/30
subprocess.run(['ffmpeg','-nostdin','-y','-v','error','-i','vo-mentah.mp3','-i','vo-penutup.mp3','-filter_complex',';'.join(F)+';'+''.join(f'[s{i}]' for i in range(len(L)))+f'amix=inputs={len(L)}:normalize=0,apad=whole_dur={DUR},atrim=0:{DUR}[o]','-map','[o]','-ac','1','-b:a','192k','vo-charter.mp3'],check=True)
open('../../kata.js','w').write('window.KATA='+json.dumps(K,ensure_ascii=False)+f';\nwindow.DURASI={DUR:.4f};\n');print(DUR,[(k['g'],k['t0']) for i,k in enumerate(K) if i==0 or K[i-1]['g']!=k['g']])
