# converged user equilibrium: conjugate Frank-Wolfe with exact line search, true relative gap including turn penalties
exec(open('model.py').read())
import pickle
def dbpr(x): return np.where(x/cap<3,t0*.6*4*x**3/cap**4,0)
def ue(od,closed,x,maxit=70,target=3e-4,tmax=60):
    T0=time.time(); y,sp,lost,_=aon(bpr(x),closed,od); Cx=None; s=None; hist=[]
    # start from an all-or-nothing load so the turn cost is known
    t=bpr(x); x=y; Cx=sp-(t*y).sum(); Cs=0
    for k in range(maxit):
        t=bpr(x); y,sp,lost,_=aon(t,closed,od); Cy=sp-(t*y).sum(); tot=(t*x).sum()+Cx; gap=(tot-sp)/tot; hist.append(gap)
        if gap<target or time.time()-T0>tmax: break
        if s is None: s,Cs=y,Cy
        else:
            h=dbpr(x); a_=((s-x)*h*(y-x)).sum(); b_=((s-x)*h*(y-s)).sum(); al=0 if b_==0 else a_/b_; al=min(max(al,0),.99) if np.isfinite(al) and al>=0 else 0
            s,Cs=al*s+(1-al)*y,al*Cs+(1-al)*Cy
        d=s-x; dC=Cs-Cx; f=lambda a:(bpr(x+a*d)*d).sum()+dC
        if f(0)>=0: s,Cs=y,Cy; d=s-x; dC=Cs-Cx
        lo,hi=0.,1.
        if f(1)<=0: lo=1.
        else:
            for _ in range(30):
                m=(lo+hi)/2
                if f(m)<0: lo=m
                else: hi=m
        a=max(lo,1e-4); x=x+a*d; Cx=Cx+a*dC
    return x,Cx,lost,hist
def closure(k):
    if k!='gate': return scen(k)
    c=scen('plan').copy(); g=[i for i in range(M) if NAME[i]=='Bennett Street' and dirof(i)=='W']; c[max(g,key=lambda i:MID[i][0])]=True; return c
if __name__=='__main__' and len(sys.argv)>3:
    d,seed,k=sys.argv[1:4]; OD,_=pickle.load(open(f'{d}/od_{PER}{seed}.pkl','rb')); k_=k; k=k.replace('15','')
    if k_!=k: OD=OD*(1-.15*pickle.load(open(f'{d}/r_{PER}{seed}_base.pkl','rb'))['share'])
    c=closure(k); f=f'{d}/r_{PER}{seed}_base.pkl'; x0=pickle.load(open(f,'rb'))['x'].copy(); x0[c]=0
    x,Cx,lost,h=ue(OD,c,x0); t=bpr(x)
    pickle.dump(dict(x=x,vht=((x*t).sum()+Cx)/60,lost=lost,gap=h[-1],it=len(h)),open(f'data5/ue_{d}_{PER}{seed}_{k_}.pkl','wb')); print(d,PER,seed,k_,'it',len(h),'gap',[f'{100*v:.3f}%' for v in h[::10]+h[-1:]],'vht',round(((x*t).sum()+Cx)/60,1),'lost',round(lost,1))
