# 4-fold holdout on the recent counts, morning, seed 0
exec(open('model.py').read())
import pickle
fold=int(sys.argv[1]); none=scen('base'); seed=0
new=[k for k,c in enumerate(COUNTS) if c[6]==1 and not c[0].startswith('Peabody')]
np.random.default_rng(7).shuffle(new); hold=new[fold::4]
k0=[i for i,c in enumerate(COUNTS) if c[0].startswith('Peabody')][0]; WT[k0]=0.
W=WT.copy(); W[hold]=0
for k,ii in enumerate(CI):
    for i in ii: SELPOS.setdefault(i,[]).append(k)
g_=dijkstra(graph(t0,none),indices=np.arange(M,M+nz))[:,M+nz:]; OD[~np.isfinite(g_)]=0
prior=OD.copy(); T0=time.time()
for it in range(33):
    x,lost,Pm=assign(OD,none,n=5,sel=CI)
    e=np.array([x[s].sum() for s in CI]); r=np.clip(TGT/np.maximum(e,1),.4,2.5)
    if it==0: e0=e.copy()
    if it==32 or time.time()-T0>140: break
    lw=(Pm*(np.log(r)*W)).sum(2)/np.maximum((Pm*W).sum(2),1)
    OD=np.clip(OD*np.exp(.8*lw),prior*.02,prior*12)
pickle.dump([(COUNTS[k][0],TGT[k],e[k],e0[k]) for k in hold],open(f'data5/cv{fold}.pkl','wb')); print('fold',fold,'it',it,round(time.time()-T0))
