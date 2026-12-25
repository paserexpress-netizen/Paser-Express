"""menyusun narasi (potong per kalimat, tempatkan) + kata.js + efek buatan sendiri"""
import json,subprocess,re,math,struct,os
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/assets/audio');DUR=36.4
# vo-mentah (0-40 dtk) + tiga kalimat pengganti yang lebih sopan (mulai 40 dtk), keras suaranya disamakan
subprocess.run(['ffmpeg','-y','-v','error','-i','vo-mentah.mp3','-i','vo-sopan.mp3','-filter_complex',"[0:a]aresample=44100,apad=whole_dur=40,atrim=0:40[a];[1:a]aresample=44100,volume='if(lt(t,5.2),0.81,if(lt(t,9.35),1.68,1.19))':eval=frame[b];[a][b]concat=n=2:v=0:a=1[o]",'-map','[o]','vo-gabungan.wav'],check=True)
SEG=[(40.0,44.95,.30),(5.29,7.47,5.55),(7.89,8.54,8.0),(8.96,9.55,11.1),(9.89,11.68,12.0),(11.99,13.25,14.5),(13.58,14.87,16.95),(15.21,16.87,18.7),(45.47,46.83,21.6),(47.19,49.12,23.35),(49.60,52.14,26.3),(23.50,25.69,29.0),(25.90,26.88,32.35),(27.02,28.49,33.6)]
f=[];n=len(SEG)
for i,(a,b,d) in enumerate(SEG):
    ms=int(d*1000);f.append(f"[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS,afade=t=in:d=0.012,afade=t=out:st={b-a-.03:.3f}:d=0.03,adelay={ms}|{ms}[s{i}]")
subprocess.run(['ffmpeg','-y','-v','error','-i','vo-gabungan.wav','-filter_complex',';'.join(f)+';'+''.join(f'[s{i}]' for i in range(n))+f'amix=inputs={n}:normalize=0,apad=whole_dur={DUR},atrim=0:{DUR}[o]','-map','[o]','-b:a','192k','vo-dok.mp3'],check=True)
T='''Pagi 40.120 40.320|hari, 40.400 40.810|di 41.226 41.280|Balikpapan. 41.360 41.880|Seorang 42.560 42.960|penumpang 43.040 43.360|mudik, 43.440 43.710|mulai 44.200 44.400|terlihat. 44.480 44.900|Katanya, 5.364 6.164|cuma 6.324 6.484|bawa 6.564 6.724|satu 6.804 7.124|tas. 7.204 7.46|Mari 7.924 8.084|kita 8.124 8.244|hitung. 8.324 8.53|Itu 9.0 9.244|dia. 9.284 9.54|Jemputannya, 9.924 10.724|datang 10.884 11.124|sendiri. 11.204 11.67|Tidak 12.071 12.244|perlu 12.324 12.484|ke 12.524 12.564|terminal. 12.644 13.24|Musim 13.75 13.924|menyeberang 14.004 14.404|tiba. 14.484 14.86|Ia, 15.364 15.7|langsung 15.844 16.244|bikin 16.324 16.484|story. 16.564 16.86|Lima 45.520 45.680|menit 45.760 46.000|di 46.080 46.160|jalan 46.200 46.400|darat... 46.480 46.780|semua 47.280 47.600|penumpang, 47.680 48.250|tertidur. 48.570 49.080|Akhirnya, 49.680 50.430|sampai 50.720 51.120|di 51.200 51.280|kampung 51.320 51.600|halaman. 51.720 52.100|Yang 23.604 23.684|ditanya 23.764 24.084|duluan... 24.164 24.8|oleh-olehnya. 24.991 25.67|Paser 25.997 26.244|Express. 26.324 26.87|Pesan 27.204 27.364|seat, 27.444 27.7|lewat 27.897 28.084|WhatsApp. 28.164 28.47'''
r=subprocess.run(['ffmpeg','-i','vo-gabungan.wav','-af','silencedetect=n=-38dB:d=0.12','-f','null','-'],capture_output=True,text=True).stderr
st=[float(x) for x in re.findall(r'silence_start: ([\d.]+)',r)];en=[float(x) for x in re.findall(r'silence_end: ([\d.]+)',r)]
K=[]
for w in T.split('|'):
    a,b,c=w.rsplit(' ',2);b=float(b);c=float(c);s=next(i for i,q in enumerate(SEG) if q[0]-.02<=b<q[1])
    for x,y in zip(st,en):
        if x<=b+.03<y and y-b<.22:b=min(y,c-.05)
        if max(b+.06,c-.35)<x<c:c=x+.03;break
    o=SEG[s][2]-SEG[s][0];K.append(dict(t0=round(b+o,3),t1=round(c+o,3),w=a,g=s))
raw=subprocess.run(['ffmpeg','-v','error','-i','vo-dok.mp3','-ac','1','-ar','12000','-f','f32le','-'],capture_output=True).stdout
x=struct.unpack(f'{len(raw)//4}f',raw);A=[]
for i in range(int(DUR*30)):
    c=int((i/30+.012)*12000);w=x[max(0,c-260):c+260];A.append(math.sqrt(sum(v*v for v in w)/max(1,len(w))))
p=sorted(A)[int(len(A)*.95)];A=[round(min(1,(v/p))**.75,3) if v/p>.05 else 0 for v in A]
open('../../kata.js','w').write('window.KATA='+json.dumps(K,ensure_ascii=False)+';\nwindow.AMPL='+json.dumps(A)+';\n')
print(' '.join(f"{k['w']}@{k['t0']}-{k['t1']}" for k in K))
def ef(src,af,out):subprocess.run(['ffmpeg','-y','-v','error','-f','lavfi','-i',src,'-af',af,out],check=True)
ef("aevalsrc='(0.5*sin(2*PI*494*t)+0.35*sin(2*PI*622*t)+0.16*sin(2*PI*988*t)+0.1*sin(2*PI*1244*t))*(between(t,0,0.13)+between(t,0.21,0.42))':s=44100:d=0.6","lowpass=3200,volume=0.7","sfx-klakson.mp3")
ef("anoisesrc=c=pink:a=0.9:d=1.3:r=44100:seed=7","highpass=250,lowpass=5200,afade=t=in:d=0.09:curve=qsin,afade=t=out:st=0.14:d=1.15:curve=exp,volume=1.6","sfx-cebur.mp3")
ef("anoisesrc=c=brown:a=0.9:d=4.1:r=44100:seed=3","highpass=120,lowpass=2200,tremolo=f=1.4:d=0.55,afade=t=in:d=0.4,afade=t=out:st=3.2:d=0.9,volume=1.5","sfx-ombak.mp3")
os.remove('vo-gabungan.wav')
