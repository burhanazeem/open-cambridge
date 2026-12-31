import cv2,glob,re,numpy as np,random,sys
from concurrent.futures import ThreadPoolExecutor
D={}
for f in sorted(glob.glob('pics/*.jpg')):
    m=re.match(r'pics/(ma_cambridge_(.+?)_(\d+)_360)-\d+\.jpg',f)
    if m: D.setdefault(m[2]+'_'+m[3],[]).append(f)
out=[]
for k,v in D.items():
    random.seed(1); v=random.sample(v,min(36,len(v)))
    rd=lambda f:cv2.imread(f,cv2.IMREAD_REDUCED_COLOR_4)
    with ThreadPoolExecutor(4) as ex: S=np.array([cv2.resize(x,(1600,800))[400:] for x in ex.map(rd,v) if x is not None],np.float32)
    med=np.median(S,0); mad=np.median(np.abs(S-med),0).mean(-1); np.savez('car_'+k+'.npz',med=med.astype(np.uint8),mad=mad); print(k,len(v)); a=med.astype(np.uint8); cv2.putText(a,k,(10,30),0,1,(0,0,255),2); out.append(a)
cv2.imwrite('cars.jpg',np.vstack(out))
