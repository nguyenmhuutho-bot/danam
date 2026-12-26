# như doc.py nhưng tự nghe lại, tối đa 4 lần, giữ bản rõ nhất. python doc2.py <giọng> <phần> <tổng> kb…
import sys,json,hashlib,os,re,difflib,numpy as np,soundfile as sf,soxr
os.environ['HF_HUB_OFFLINE']='1'
g,i,n=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); L=[]
for f in sys.argv[4:]:
    for c in json.load(open(f)):
        for x in c['loi']:
            if x['d'] not in L: L.append(x['d'])
from vieneu import Vieneu
from faster_whisper import WhisperModel
v=Vieneu(); m=WhisperModel('medium',device='cpu',compute_type='int8',cpu_threads=2)
SO={'một':'1','hai':'2','ba':'3','năm tám 2 năm không':'58250'}
def N(s):
    s=re.sub(r'[^\w ]',' ',s.lower()); 
    for a,b in (('năm tám hai năm không','58250'),('hai mươi bốn','24'),('một trăm phần trăm','100'),('ô kê','ok'),('lai','line'),('like','line'),('pi đi ép','pdf'),('tích tốc','tiktok'),('tik tok','tiktok'),('áp','app'),('một','1'),('hai','2'),('ba','3')): s=re.sub(r'\b'+a+r'\b',b,s)
    return s.split()
for j,t in enumerate(L):
    if j%n!=i: continue
    p=f"w/{hashlib.md5((g+'|'+t).encode()).hexdigest()[:12]}.wav"
    if os.path.exists(p): continue
    best=(-1,)
    for k in range(3):
        a=np.asarray(v.infer(t,voice=g),dtype='float32').squeeze(); d=len(a)/48000; cps=len(t)/d
        s,_=m.transcribe(soxr.resample(a,48000,16000),language='vi',beam_size=1); h=' '.join(x.text.strip() for x in s)
        r=difflib.SequenceMatcher(None,N(t),N(h)).ratio()-(.15 if cps<8 or cps>23 else 0)
        if r>best[0]: best=(r,a,h,cps)
        if r>=.85: break
    v.save(best[1],p); print(f'{best[0]:.2f} {best[3]:.0f}c/s lần{k+1} | {t} || {best[2] if best[0]<.9 else ""}',flush=True)
