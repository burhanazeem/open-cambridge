import sys; sys.argv=['export.py','out_w','full']
exec(open('export.py').read().split("if __name__=='__main__':")[0])
import cache,os,time,json
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True); t0=time.time(); po=load_poses(POSES); W=json.load(open('walls.json')); C=np.array([p['C'][:2] for p in po]); L=[]
    for w in W:
        a,u,n,l=frame(w); v=C-a
        if ((v@n>2.5)&(v@n<27)&(v@u>-12)&(v@u<l+12)).sum()>=2: L.append(w)
    g=cache.walls([W.index(w) for w in L],FILES); slim=lambda c,r:[dict(id=p['id'],C=p['C'],R=p['R'],n=p['n'],t=p['t'],drive=p['drive']) for p in po if np.hypot(p['C'][0]-c[0],p['C'][1]-c[1])<r]
    jobs=[(w,q,slim((to_m(w['a'])+to_m(w['b']))/2,w['L']*FT/2+34)) for w,q in zip(L,g)]
    with ProcessPoolExecutor(6) as ex: R=[r['meta'] for r in ex.map(one_wall,jobs,chunksize=2) if r]
    json.dump(R,open('walls_made.json','w')); print(len(R),time.time()-t0)
