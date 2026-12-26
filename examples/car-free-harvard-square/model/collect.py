import sys; sys.argv=['x']
exec(open('model.py').read())
import pickle
VS=[(d,s) for d in('data2','data3') for s in(0,1)]; PP=('am','pm'); K=('base','pilot','plan','gate','church','max')
R={(p,v,k):pickle.load(open(f'data5/ue_{v[0]}_{p}{v[1]}_{k}.pkl','rb')) for p in PP for v in VS for k in K+('gate15',)}
core={(p,v):pickle.load(open(f'{v[0]}/r_{p}{v[1]}_base.pkl','rb'))['core_trips'] for p in PP for v in VS}
trips={(p,v):pickle.load(open(f'{v[0]}/od_{p}{v[1]}.pkl','rb'))[0].sum() for p in PP for v in VS}
avg={(p,k):np.mean([R[p,v,k]['x'] for v in VS],0) for p in PP for k in K}
geh=lambda m,c:np.sqrt(2*(m-c)**2/(m+c))
T={p:np.array([c[5][i] for c in COUNTS],float) for i,p in enumerate(PP)}; new=np.array([c[6]==1 for c in COUNTS]); pea=np.array([c[0].startswith('Peabody') for c in COUNTS])
print('worst gap %',round(100*max(r['gap'] for r in R.values()),3),'median',round(100*float(np.median([r['gap'] for r in R.values()])),3))
E={}; out=dict(fit={},tot={},flows=[],counts=[])
for p in PP:
    for v in VS:
        e=np.array([R[p,v,'base']['x'][c].sum() for c in CI]); E[p,v]=e; use=~pea if v[0]=='data3' else np.ones(len(CI),bool); g=geh(e,T[p])
        out['fit'][f'{p}{v[0]}{v[1]}']=dict(med=float(np.median(abs(e/T[p]-1)[use])),geh5=int((g[use]<5).sum()),n=int(use.sum())); print(p,v,'median miss',round(100*float(np.median(abs(e/T[p]-1)[use])),1),'%  GEH<5',int((g[use]<5).sum()),'/',int(use.sum()),'recent',int((g[use&new]<5).sum()),'/',int((use&new).sum()),'NB sensor link',round(e[pea][0]),'core',round(core[p,v]),'trips',round(trips[p,v]))
ea={p:np.mean([E[p,v] for v in VS],0) for p in PP}; ga={p:geh(ea[p],T[p]) for p in PP}
print('avg GEH>=5',[(p,COUNTS[i][0],round(T[p][i]),round(ea[p][i]),round(ga[p][i],1)) for p in PP for i in np.where(ga[p]>=5)[0]])
for i,c in enumerate(COUNTS): out['counts'].append(dict(n=c[0],new=bool(new[i]),c=[round(T[p][i]) for p in PP],m=[round(float(ea[p][i])) for p in PP],g=[round(float(ga[p][i]),1) for p in PP]))
for p in PP:
    for k in K+('gate15',):
        dv=[(R[p,v,k]['vht']-R[p,v,'base']['vht'])*60/core[p,v] for v in VS]; pv=[100*(R[p,v,k]['vht']/R[p,v,'base']['vht']-1) for v in VS]; vm=[100*((R[p,v,k]['x']*LEN).sum()/(R[p,v,'base']['x']*LEN).sum()-1) for v in VS]
        out['tot'][p+k]=dict(min=[round(float(z),2) for z in dv],vht=[round(float(z),2) for z in pv],vmt=[round(float(z),2) for z in vm]); print(p,k,'min/diverted',np.round(dv,1).tolist(),'mean',round(float(np.mean(dv)),2),'VHT%',np.round(pv,2).tolist(),'VMT%',np.round(vm,2).tolist())
    print(p,'base VHT',[round(R[p,v,'base']['vht']) for v in VS],'VMT',[round((R[p,v,'base']['x']*LEN).sum()/1609.34) for v in VS],'lost',max(R[p,v,k]['lost'] for v in VS for k in K))
pick=lambda n,d,lo,la:min((i for i in range(M) if i not in EXTRA and NAME[i]==n and (not d or dirof(i)==d)),key=lambda i:math.dist(MID[i],xy(lo,la)))
L=[('Turnaround by the Old Burying Ground','into Peabody St',('','',-71.119,42.37505)),('Hawthorn St','southbound',('Hawthorn Street','S',-71.1250,42.3754)),('Hawthorn St south of Mt Auburn St','southbound',('Hawthorn Street','S',-71.12661,42.37379)),('Mason St','eastbound',('Mason Street','E',-71.1230,42.3764)),('Ash St','northbound',('Ash Street','N',-71.1240,42.3745)),('Garden St at Appian Way','eastbound',('Garden Street','E',-71.1205,42.3758)),('Mt Auburn St at DeWolfe St','eastbound',('Mount Auburn Street','E',-71.1166,42.3713)),('Plympton St near the river','northbound',('Plympton Street','N',-71.1181,42.3697)),('DeWolfe St near the river','southbound',('DeWolfe Street','S',-71.1163,42.3707)),('Bennett St at Eliot St','westbound',('Bennett Street','W',-71.1222,42.3724)),('Quincy St','northbound',('Quincy Street','N',-71.1148,42.3735)),('Broadway west of Trowbridge St','westbound',('Broadway','W',-71.11221,42.37375)),('Trowbridge St','northbound',('Trowbridge Street','N',-71.1120,42.3720)),('Memorial Dr west of JFK St','southbound',('Memorial Drive','S',-71.1240,42.3712)),('Memorial Dr west of JFK St','northbound',('Memorial Drive','N',-71.1240,42.3712)),('Cambridge St underpass','eastbound',('Cambridge Street','E',-71.1170,42.3755)),('Church St','westbound',('Church Street','W',-71.1195,42.37445)),('Dunster St near the river','northbound',('Dunster Street','N',-71.1194,42.3722))]
r5=lambda z:int(5*round(float(z)/5))
for n,d,a in L:
    i=pick(*a); o=dict(n=n,d=d,cap=int(cap[i]))
    for p in PP: o[p]=[r5(avg[p,k][i]) for k in K]; o[p+'lo']=[r5(min(R[p,v,k]['x'][i] for v in VS)) for k in K]; o[p+'hi']=[r5(max(R[p,v,k]['x'][i] for v in VS)) for k in K]
    out['flows'].append(o); print(n,d,o['cap'],'am',o['am'],'range gate',o['amlo'][3],o['amhi'][3],'pm',o['pm'],'range gate',o['pmlo'][3],o['pmhi'][3])
j=[k for k in EXTRA if EXTRA[k]=='jfk2']
for p in PP: print('new JFK lane',p,r5(max(avg[p,'pilot'][k] for k in j)))
for p in PP:
    for q in('plan','gate','max'):
        best={}
        for i in np.where(np.hypot(MID[:,0],MID[:,1])<1100)[0]:
            if i in EXTRA: continue
            k=(NAME[i] or 'unnamed',dirof(i)); r=avg[p,q][i]/cap[i]
            if r>.95 and avg[p,q][i]-avg[p,'base'][i]>25 and r>best.get(k,(0,))[0]: best[k]=(round(float(r),2),round(float(avg[p,'base'][i])),round(float(avg[p,q][i])),int(cap[i]),round(float(LA[i]),4),round(float(LO[i]),4))
        print('near full and rising',p,q,sorted([k+v for k,v in best.items()],key=lambda z:-z[2]))
# Expose the held-out predictions used for the reported validation error.
import csv
errors = []
with open("data5/holdouts.csv", "w", newline="") as report:
    writer = csv.writer(report)
    writer.writerow(["fold", "count", "morning_observed", "morning_predicted", "before_fit"])
    for fold in range(4):
        with open(f"data5/cv{fold}.pkl", "rb") as source:
            for label, observed, predicted, before in pickle.load(source):
                writer.writerow([fold, label, observed, predicted, before])
                errors.append(abs(predicted / observed - 1))
print("Held-out morning counts", len(errors), "median absolute percentage error", round(100 * float(np.median(errors)), 1))
json.dump(out,open('data5/final.json','w'))
