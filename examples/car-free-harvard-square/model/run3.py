exec(open('model.py').read())
import pickle
seed,sc=sys.argv[1],sys.argv[2]
OD,_=pickle.load(open(f'data3/od_{PER}{seed}.pkl','rb'))
b=scen('base')
core=scen('plan')&~b
SELPOS.clear()
for i in np.where(core)[0]: SELPOS.setdefault(i,[]).append(0)
R={}
if sc=='base':
    x,l,P0=assign(OD,b,n=16,sel=[0]); R['x']=x; R['share']=P0[:,:,0]; R['lost']=l; R['core_trips']=(OD*P0[:,:,0]).sum()
    # where trips that use the core come from and go to
    R['pairs']=[(float((OD*P0[:,:,0])[o,q]),C[o].tolist(),C[q].tolist(),Z[o][5],Z[q][5]) for o,q in zip(*np.where(OD*P0[:,:,0]>4))]
    t=bpr(x); R['vht']=(x*t).sum()/60
else:
    c=scen(sc)
    B=pickle.load(open(f'data3/r_{PER}{seed}_base.pkl','rb'))
    for ev in(0,.15):
        od=OD*(1-ev*B['share']); x,l,_=assign(od,c,n=16); t=bpr(x)
        R[ev]=dict(x=x,lost=l,vht=(x*t).sum()/60,trips=od.sum())
pickle.dump(R,open(f'data3/r_{PER}{seed}_{sc}.pkl','wb')); print(seed,sc,{k:(round(float(v),1) if np.isscalar(v) else '') for k,v in R.items()})
