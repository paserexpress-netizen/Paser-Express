"""python3 konten/lama.py : catat lama tiap video di folder ini"""
import glob,json,os,subprocess
D=os.path.dirname(os.path.abspath(__file__));L={}
for p in sorted(glob.glob(D+'/*.mp4')):
    L[os.path.basename(p)[:-4]]=round(float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p],capture_output=True,text=True).stdout))
json.dump(L,open(D+'/lama.json','w'),indent=1);print(L)
