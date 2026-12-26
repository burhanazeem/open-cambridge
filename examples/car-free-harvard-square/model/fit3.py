exec(open('model.py').read())
import pickle
k0=[i for i,c in enumerate(COUNTS) if c[0].startswith('Peabody')][0]; WT[k0]=0.
seed=int(sys.argv[1]); none=scen('base')
for k,ii in enumerate(CI):
    for i in ii: SELPOS.setdefault(i,[]).append(k)
g_=dijkstra(graph(t0,none),indices=np.arange(M,M+nz))[:,M+nz:]; OD[~np.isfinite(g_)]=0
OD*=np.exp(np.random.default_rng(seed).normal(0,.6 if seed else 0,OD.shape)); prior=OD.copy(); T0=time.time()
for it in range(33):
    x,lost,Pm=assign(OD,none,n=5,sel=CI)
    e=np.array([x[s].sum() for s in CI]); r=np.clip(TGT/np.maximum(e,1),.4,2.5)
    if it%11==0 or it==32: print(PER,seed,it,round(time.time()-T0),'med err',np.median(abs(e/TGT-1)[WT==1]).round(3),np.median(abs(e/TGT-1)).round(3),'trips',round(OD.sum()),flush=True)
    if it==32 or time.time()-T0>300: break
    lw=(Pm*(np.log(r)*WT)).sum(2)/np.maximum((Pm*WT).sum(2),1)
    OD=np.clip(OD*np.exp(.8*lw),prior*.02,prior*12)
pickle.dump((OD,prior),open(f'data3/od_{PER}{seed}.pkl','wb'))
for c,t,v in zip(COUNTS,TGT,e): print(f'{c[0]:40s} {t:6.0f} {v:6.0f} {v/t-1:+.0%}')
