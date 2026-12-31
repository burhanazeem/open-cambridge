import sys; sys.path.insert(0,'../pave')
import numpy as np,cv2,json
from strip import K,W
from trace import s,seen,el
H,WW=seen.shape; y0,y1=int((W-44)*K),int((W+44)*K); out=[]
for x in range(0,WW,1400):
    a,b=max(0,x-60),min(WW,x+1460); im=np.array(s[y0:y1,a:b]); ok=cv2.erode(np.array(seen[y0:y1,a:b]),el(1.5)); g=cv2.GaussianBlur(cv2.cvtColor(im,cv2.COLOR_BGR2GRAY),(0,0),1.3); hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV)
    c=cv2.HoughCircles(g,cv2.HOUGH_GRADIENT_ALT,1.5,2*K,param1=60,param2=.72,minRadius=int(.55*K),maxRadius=int(1.7*K))
    if c is None: continue
    for u,v,r in c[0]:
        if not(x<=a+u<x+1400) or not ok[int(v),int(u)]: continue
        out.append((a+u,y0+v,r))
print(len(out)); T=[]
for i,(u,v,r) in list(enumerate(out))[96:]:
    p=int(2.6*K); t=np.array(s[int(v)-p:int(v)+p,max(0,int(u)-p):int(u)+p]); t=cv2.resize(t,(110,110)); cv2.putText(t,f'{i}',(3,14),0,.45,(0,255,255),1); T.append(t)
while len(T)%12: T.append(np.zeros((110,110,3),np.uint8))
cv2.imwrite('../pave/lids2.jpg',np.vstack([np.hstack(T[i:i+12]) for i in range(0,len(T),12)])); json.dump([list(map(float,o)) for o in out],open('../pave/lids.json','w'))
