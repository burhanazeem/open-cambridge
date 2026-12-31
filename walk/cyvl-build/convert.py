import numpy as np,os,glob; from store import *
for f in sorted(glob.glob('area/*.npz'))+['proto/b4.npz']:
    n=os.path.basename(f)[:-4]; 
    if n=='b4': n='proto_b4'
    if os.path.isdir('area/'+n): continue
    z=np.load(f); m=int(z['n'])
    if m: print(n,write(n,[{k:z[k] for k in KEYS}]))
    else: print(n,write(n,[]))
