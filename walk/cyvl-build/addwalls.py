"""Add walls that an export left out. usage: addwalls.py RAW OUT"""
import sys
if sys.argv[-1]!='full': RAW,DST=sys.argv[1:3]; sys.argv=['export.py',DST,'full']      # workers start with the arguments already changed
exec(open('export.py').read().split("if __name__=='__main__':")[0])
import cache
SKIP={'w5030-0-4'}      # City Hall stands behind a hedge and a lawn, and its lower wall came out smeared
if __name__=='__main__':
    ix=json.load(open(RAW+'/index.json')); made={m['image'] for m in ix['meshes']}; po=load_poses(POSES); W=json.load(open('walls.json')); C=np.array([p['C'][:2] for p in po]); L=[]
    for w in W:
        a,u,n,l=frame(w); v=C-a
        if ((v@n>2.5)&(v@n<27)&(v@u>-12)&(v@u<l+12)).sum()>=2 and f"w{w['row']}-{w['ring']}-{w['i']}" not in made|SKIP: L.append(w)
    g=cache.walls([W.index(w) for w in L],FILES); slim=lambda c,r:[dict(id=p['id'],C=p['C'],R=p['R'],n=p['n'],t=p['t'],drive=p['drive']) for p in po if np.hypot(p['C'][0]-c[0],p['C'][1]-c[1])<r]
    jobs=[(w,q,slim((to_m(w['a'])+to_m(w['b']))/2,w['L']*FT/2+34)) for w,q in zip(L,g)]
    with ProcessPoolExecutor(6) as ex: R=[r for r in ex.map(one_wall,jobs) if r]
    T=dict(position='<f4',uv='<f4',index='<u4',edge=np.uint8,fade=np.uint8); A={k:[np.fromfile(f'{RAW}/mesh-{k}.bin',t)] for k,t in T.items()}; nv,ni=len(A['edge'][0]),len(A['index'][0])
    im=cv2.imread(RAW+'/replaced.png')[::-1].copy(); grn=im[...,1].copy(); o=np.array(ix['map']['origin']); s=.5
    for r in R:
        m=r['meta']; k=len(r['pos']); print(m,flush=True); ix['meshes'].append(dict(image=m.pop('image'),v=[nv,k],i=[ni,len(r['idx'])],kind='wall',**m)); nv+=k; ni+=len(r['idx'])
        for key,x in dict(position=r['pos'],uv=r['uv'],index=r['idx'],edge=np.zeros(k,np.uint8),fade=np.full(k,255,np.uint8)).items(): A[key].append(x.ravel())
        a,b,top,foot=r['strip']; d=b-a; Lf=np.hypot(*d); d/=Lf; nn=np.array([d[1],-d[0]]); q_=max(2,int(Lf/3))
        for q in range(q_):
            s0,s1=Lf*q/q_,Lf*(q+1)/q_; t=top[int(len(top)*q/q_):max(int(len(top)*(q+1)/q_),int(len(top)*q/q_)+1)].min(); P=[a+d*s0-nn*2.2,a+d*s1-nn*2.2,a+d*s1+nn*7,a+d*s0+nn*7]; tmp=np.zeros_like(grn); cv2.fillPoly(tmp,[((np.array(P)-o)/s).round().astype(np.int32)],int(np.clip(t+.6,1,255))); grn=np.maximum(grn,tmp)
    im[...,1]=grn; cv2.imwrite(DST+'/replaced.png',im[::-1])
    for k,v in A.items(): np.concatenate(v).tofile(f'{DST}/mesh-{k}.bin')
    json.dump(ix,open(DST+'/index.json','w')); print('added',len(R),'walls; vertices',nv)
