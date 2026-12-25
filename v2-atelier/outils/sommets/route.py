# le chemin d'une montagne : de 0 m au sommet, en lacets, par où le relief est le plus doux. Sortie : la place en largeur (millièmes de la largeur de l'image) à 121 hauteurs égales
import numpy as np,sys,json; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import dijkstra; from scipy.ndimage import gaussian_filter1d
from sommets import S as SOM
def route(n):
    Q=np.load(f'h_{n}.npz');H,X,d=Q['H'],Q['X'],Q['d'];M=np.maximum.accumulate(H,0);NX,NH=240,361;gx=np.linspace(-3.3,3.3,NX);gh=np.linspace(0,8.8,NH);D=np.zeros((NH,NX))
    for j,x in enumerate(gx): c=M[:,np.argmin(abs(X-x))];i=np.searchsorted(c,gh);D[:,j]=np.where(i<len(d),d[np.minimum(i,len(d)-1)],-9)
    sx,sh=gx[1]-gx[0],gh[1]-gh[0];N=NX*NH;idx=np.arange(N).reshape(NH,NX);ea,eb,ew=[],[],[];Dr=D.ravel()
    for b in range(-4,5):   # on ne redescend jamais ; quatre pas de côté au plus par pas de hauteur
        s=idx[:-1,max(0,-b):NX-max(0,b)].ravel();t=idx[1:,max(0,b):NX+min(0,b)].ravel();dd=abs(Dr[s]-Dr[t]);w=np.hypot(sh,b*sx)+.16*np.minimum(dd,1.5)+np.where((Dr[s]<-5)|(Dr[t]<-5),30,0);ea.append(s);eb.append(t);ew.append(w)
    g=coo_matrix((np.concatenate(ew),(np.concatenate(ea),np.concatenate(eb))),shape=(N,N)).tocsr();S=M[-1];pic=X[np.argmax(np.where(abs(X)<1.2,H.max(0),0))]
    # les lacets : assez larges en bas, de plus en plus serrés ; jamais hors de la montagne
    hs=np.array([0,.8,1.75,2.75,3.75,4.75,5.65,6.5,7.3,8.0,8.8]);amp=np.array([1.2,1.5,1.9,1.8,1.7,1.55,1.35,1.05,.75,.35,0]);A=[]
    for k,(h,a) in enumerate(zip(hs,amp)):
        x=(1 if k%2 else -1)*a+pic*(h/8.8)
        if k==10: x=pic
        ok=np.nonzero(M[-1]>h+.12)[0];ok=X[ok]
        if len(ok) and k<10: lo,hi=ok[ok<=pic+.05].min() if (ok<=pic+.05).any() else ok.min(),ok.max();x=np.clip(x,lo+.25*min(1,a),hi-.25*min(1,a))
        A.append((x,h))
    no=lambda x,h:idx[int(round(h/8.8*(NH-1))),np.argmin(abs(gx-x))];P=[]
    for a,b in zip(A,A[1:]):
        _,p=dijkstra(g,indices=no(*a),return_predecessors=True);L=[no(*b)]
        while L[-1]!=no(*a): L.append(p[L[-1]]); assert L[-1]>=0,(n,a,b)
        P+=[gx[q%NX] for q in L[::-1]][(1 if P else 0):]
    v=gaussian_filter1d(np.array(P),3.2,mode='nearest');v[-6:]=np.linspace(v[-6],pic,6);u=np.interp(np.linspace(0,1,121),np.linspace(0,1,NH),v)
    return [int(round(((x-.35)/(8.849/.615*1080/1920)+.5)*1000)) for x in u]
if __name__=='__main__':
    for n in sys.argv[1:]: r=route(n);json.dump(r,open(f'r_{n}.json','w'));print(n,min(r),max(r),r[-1])
