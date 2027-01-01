import numpy as np,cv2,torch,kornia.feature as K
dev='mps'; L=K.LoFTR(pretrained='outdoor').eval().to(dev)
def crop(img,yaw,pitch,fov,W,H,interp=cv2.INTER_LINEAR):
    """Perspective view cut from an equirect image; also returns unit rays (x fwd, y left, z up) per pixel."""
    f=W/2/np.tan(np.radians(fov/2)); u,v=np.meshgrid(np.arange(W)+.5-W/2,np.arange(H)+.5-H/2); d=np.stack([np.full_like(u,f),-u,-v],-1); d/=np.linalg.norm(d,axis=-1,keepdims=True)
    a,b=np.radians(yaw),np.radians(pitch); Ry=np.array([[np.cos(b),0,-np.sin(b)],[0,1,0],[np.sin(b),0,np.cos(b)]]); Rz=np.array([[np.cos(a),-np.sin(a),0],[np.sin(a),np.cos(a),0],[0,0,1]]); d=d@(Rz@Ry).T
    h,w=img.shape[:2]; x=(.5-np.arctan2(d[...,1],d[...,0])/(2*np.pi))*w-.5; y=(.5-np.arcsin(d[...,2])/np.pi)*h-.5
    return cv2.remap(img,x.astype(np.float32),y.astype(np.float32),interp,borderMode=cv2.BORDER_WRAP),d
def loftr(a,b,conf=.5):
    t=lambda i:torch.from_numpy(i.astype(np.float32)/255)[None,None].to(dev)
    with torch.inference_mode(): m=L({'image0':t(a),'image1':t(b)})
    k=m['confidence'].cpu().numpy()>conf; return m['keypoints0'].cpu().numpy()[k],m['keypoints1'].cpu().numpy()[k]
