"""Scan tiles on disk, one plain array per field, sorted by time, so a reader touches only the seconds it needs."""
import numpy as np,os,glob
KEYS=dict(p='<f4',t='<f8',r='<f4',ring='u1',nir='<u2',cls='u1')
def write(name,parts):
    d='area/'+name; os.makedirs(d+'.part',exist_ok=True); n=sum(len(x['t']) for x in parts)
    if n:
        t=np.concatenate([x['t'] for x in parts]); o=np.argsort(t,kind='stable')
        for k,dt in KEYS.items():
            a=t if k=='t' else np.concatenate([x.pop(k) for x in parts]); np.save(f'{d}.part/{k}.npy',a[o].astype(dt)); del a
    else:
        for k,dt in KEYS.items(): np.save(f'{d}.part/{k}.npy',np.zeros((0,3) if k=='p' else 0,dt))
    os.rename(d+'.part',d); return n
def read(d): return {k:np.load(f'{d}/{k}.npy',mmap_mode='r' if os.path.getsize(f'{d}/{k}.npy')>200 else None) for k in KEYS}
def tiles(): return sorted(d for d in glob.glob('area/20*') if os.path.isdir(d) and not d.endswith('.part'))
def chunks(d,n=4000000):
    a=read(d)
    for i in range(0,len(a['t']),n): yield fixed(d,a,i,i+n),np.array(a['cls'][i:i+n])
def fixed(d,a,i,j):
    """Points i to j, moved to where all the drives agree."""
    import fixes; return fixes.move(os.path.basename(d).split('_')[0],np.array(a['t'][i:j]),a['p'][i:j]).astype(np.float32)
