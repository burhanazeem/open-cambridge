"""Road heights and standing objects for the whole street, kept in F.npz."""
import numpy as np,cv2,cache
from ground import *
from store import tiles
lo,hi=bounds(); Z,_=cache.ground(tiles(),lo,hi); F,ok=clean(Z); st=cache.standing(tiles(),lo,F).astype(np.uint8); st=cv2.morphologyEx(st,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8)); n,l,s,_=cv2.connectedComponentsWithStats(st); st=(s[:,4]>=3)[l]&(l>0); big=cv2.morphologyEx((st&(s[:,4]>=60)[l]).astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15))); big=cv2.dilate(big,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))>0; st=st|big      # barriers are hollow in the scan and their sides lean out
np.savez('F.npz',F=F,ok=ok,lo=lo,st=st); print('standing cells',st.mean().round(4))
