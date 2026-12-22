"""menyusun narasi (potong per kalimat, tempatkan) + kata.js + efek buatan sendiri"""
import json,subprocess,re,math,struct,os
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/assets/audio');DUR=27.6
SEG=[(0,4.60,.25),(4.62,7.28,4.95),(7.30,10.94,8.15),(10.95,13.72,12.35),(13.74,15.42,15.75),(15.44,17.62,17.90),(17.65,21.47,21.65)]
f=[];n=len(SEG)
for i,(a,b,d) in enumerate(SEG):
    ms=int(d*1000);f.append(f"[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS,afade=t=in:d=0.012,afade=t=out:st={b-a-.03:.3f}:d=0.03,adelay={ms}|{ms}[s{i}]")
subprocess.run(['ffmpeg','-y','-v','error','-i','vo-koper-mentah.mp3','-filter_complex',';'.join(f)+';'+''.join(f'[s{i}]' for i in range(n))+f'amix=inputs={n}:normalize=0,apad=whole_dur={DUR},atrim=0:{DUR}[o]','-map','[o]','-b:a','192k','vo-koper.mp3'],check=True)
T='''Aku .08 .4|koper. .48 1.36|Tiap 1.6 1.84|mudik... 1.88 2.6|aku 2.8 2.96|paling 3.04 3.28|takut 3.32 3.6|ditinggal. 3.76 4.56|Eh? 4.8 5.16|Dijemput 5.28 6.08|di 6.16 6.2|depan 6.24 6.48|rumah! 6.56 7.2|Dari 7.427 7.52|Semayang, 7.6 8.24|nyeberang 8.32 8.72|dulu 8.76 9.04|naik 9.12 9.28|speed. 9.4 9.62|Wuuuhuuu! 9.76 10.84|Sampai 11.031 11.28|Penajam... 11.36 12.2|mobilnya 12.24 12.64|sudah 12.68 12.88|nunggu! 12.96 13.72|Lanjut 13.904 14.16|jalan 14.24 14.48|darat 14.56 14.72|ke 14.8 14.88|Grogot. 14.92 15.4|Nek... 15.58 16.2|aku 16.32 16.56|pulang! 16.72 17.6|Mudik 17.833 18.16|diantar 18.24 18.72|Paser 18.76 19.04|Express. 19.12 19.76|Pesan 19.84 20.08|seat 20.16 20.32|lewat 20.4 20.56|WhatsApp, 20.64 21|ya! 21.04 21.44'''
r=subprocess.run(['ffmpeg','-i','vo-koper-mentah.mp3','-af','silencedetect=n=-38dB:d=0.12','-f','null','-'],capture_output=True,text=True).stderr
st=[float(x) for x in re.findall(r'silence_start: ([\d.]+)',r)];en=[float(x) for x in re.findall(r'silence_end: ([\d.]+)',r)]
K=[]
for w in T.split('|'):
    a,b,c=w.rsplit(' ',2);b=float(b);c=float(c);s=next(i for i,q in enumerate(SEG) if q[0]-.02<=b<q[1])
    for x,y in zip(st,en):
        if x<=b+.03<y and y-b<.22:b=min(y,c-.05)
        if max(b+.06,c-.35)<x<c:c=x+.03;break
    o=SEG[s][2]-SEG[s][0];K.append(dict(t0=round(b+o,3),t1=round(c+o,3),w=a,g=s))
raw=subprocess.run(['ffmpeg','-v','error','-i','vo-koper.mp3','-ac','1','-ar','12000','-f','f32le','-'],capture_output=True).stdout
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
