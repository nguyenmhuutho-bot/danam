# python tieng.py <giọng> <ma> [tốc độ, 1 = như giọng gốc]: ghép tiếng, tính mốc giờ → <ma>.wav, <ma>_t.json
import sys,json,hashlib,subprocess,numpy as np,soundfile as sf
g,ma=sys.argv[1:3]; NH=float((sys.argv+['1'])[3]); Q=float((sys.argv+['0']*9)[4]) or (1 if NH<1.3 else .55); SR=48000; C=json.load(open(ma+'.json')); out=[]; T=0.0; tap=[]
def doc(t):
    a,sr=sf.read(f"w/{hashlib.md5((g+'|'+t).encode()).hexdigest()[:12]}.wav",dtype='float32'); assert sr==SR
    if a.ndim>1: a=a.mean(1)
    if NH!=1: a=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-f','f32le','-ar','48000','-ac','1','-i','-','-af',f'atempo={NH}','-f','f32le','-'],input=a.tobytes(),capture_output=True,check=True).stdout,dtype='float32')
    n=480; e=np.array([np.sqrt((a[i:i+n]**2).mean()) for i in range(0,len(a)-n,n)]); k=np.where(e>.006)[0]   # cắt khoảng lặng hai đầu
    a=a[max(0,(k[0]-4)*n):(k[-1]+9)*n].copy(); f=min(400,len(a)//4); a[:f]*=np.linspace(0,1,f); a[-f:]*=np.linspace(1,0,f); v=np.sqrt((a[np.abs(a)>.01]**2).mean()); return a*(.1/v)
def lang(s): return np.zeros(int(s*SR),dtype='float32')
for c in C:
    c['t0']=T; truoc={'mo':.5,'the':.35,'ket':.4,'canh':.32}[c['k']]*Q; out.append(lang(truoc)); T+=len(out[-1])/SR
    for i,l in enumerate(c['loi']):
        if i: out.append(lang(.28*Q)); T+=len(out[-1])/SR
        a=doc(l['d']); out.append(a); T+=len(a)/SR; l['t1']=T
    sau={'mo':.6,'the':.45,'ket':.9,'canh':.72 if c.get('cham') else .38*Q}[c['k']]
    if Q<1: sau=max(sau,(1.85 if c.get('cham') else 1.6)-(T-c['t0']))   # cảnh quá ngắn thì không kịp nhìn
    if c['k']=='canh' and c['cham']: tap.append(T+sau-.62)
    if c is C[-1]: sau=1.8
    out.append(lang(sau)); T+=len(out[-1])/SR; c['t1']=T
a=np.concatenate(out); t=np.arange(int(.05*SR))/SR; tk=(np.sin(2*np.pi*1500*t)*np.exp(-t*110)*.16).astype('float32')
for s in tap: i=int(s*SR); a[i:i+len(tk)]+=tk[:max(0,len(a)-i)]
sf.write(ma+'.wav',np.clip(a,-.98,.98),SR); json.dump(C,open(ma+'_t.json','w'),ensure_ascii=False); print(ma,round(T,1),'giây')
