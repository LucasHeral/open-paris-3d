"""The two big stadiums exactly as the laser sees them: outline, every rib, and the real curve of the roof."""
import os,json,numpy as np,cv2
S=os.environ['SRC']; D=os.path.dirname(os.path.abspath(__file__))+'/../data/places.json'
M=np.load(S+'/mnt.npy',mmap_mode='r');H=np.load(S+'/mnh.npy',mmap_mode='r'); O=2650
def crop(c,s): i,j=int(c[0]-s+O),int(c[1]-s+O); return np.array(M[j:j+2*s,i:i+2*s],float),np.array(H[j:j+2*s,i:i+2*s],float),np.array([i-O+.5,j-O+.5])
def sm(a,s): return cv2.GaussianBlur(a.astype('f4'),(0,0),s)
def at(A,o,P): P=np.asarray(P,float)-o; return cv2.remap(A.astype('f4'),P[...,0].astype('f4').reshape(1,-1),P[...,1].astype('f4').reshape(1,-1),cv2.INTER_LINEAR).reshape(P.shape[:-1])
def blob(K,c0):
    n,L=cv2.connectedComponents(K.astype('u1')); best=max(range(1,n),key=lambda k:(L==k).sum()); return L==best
def edges(K,o,ce,th):
    r=np.arange(5,170,.25); Ro=[];Ri=[]
    for t in th:
        v=at(K.astype('f4'),o,ce+np.outer(r,[np.cos(t),np.sin(t)]))>.5; w=np.flatnonzero(v); Ri.append(r[w[0]]); Ro.append(r[w[-1]])
    return np.array(Ro),np.array(Ri)
cm=lambda a,k:np.array([np.median(np.take(a,range(i-k,i+k+1),mode='wrap')) for i in range(len(a))])
F=[0,.04,.1,.2,.35,.55,.75,.92,1]
r1=lambda a:[int(round(v*10)) for v in np.asarray(a).ravel()]
def roof(A,K,o,P,Q,F):
    # heights only where there is a roof, so that the edges do not fall to the ground
    w=sm(K,.8); G=sm(np.where(K,A,0),.8)/np.maximum(w,1e-3); return np.array([[at(G,o,(p+(q-p)*np.clip(f,.025,.975))[None])[0] for f in F] for p,q in zip(P,Q)])
d=json.load(open(D)); out={}
for s in d['stades']:
    if s[1][0] not in 'PJ': continue
    parc=s[1][0]=='P'; c0=np.array(s[2])/10; m,h,o=crop(c0,150); K=blob(cv2.morphologyEx((h>(19 if parc else 8)).astype('u1'),cv2.MORPH_CLOSE,np.ones((3,3))),c0)
    yy,xx=np.nonzero(K); ce=c0; y0=float(np.median(at(m,o,ce+np.random.default_rng(1).uniform(-20,20,(60,2)))))
    A=m+h-y0
    if parc:
        th=np.linspace(0,2*np.pi,1440,endpoint=False); ro,ri=edges(K,o,ce,th); base=cm(ro,22); ex=ro-base; ex=np.convolve(np.r_[ex[-8:],ex,ex[:8]],np.ones(5)/5,'same')[8:-8]
        pk=[i for i in range(1440) if ex[i]>.7 and ex[i]==max(np.take(ex,range(i-9,i+10),mode='wrap'))]; pk=[p for j,p in enumerate(pk) if j==0 or p-pk[j-1]>5]; print('ribs',len(pk),np.diff(pk).tolist())
        gaps=np.diff(pk+[pk[0]+1440]); 
        while len(pk)<50: i=int(np.argmax(gaps)); pk.insert(i+1,int(pk[i]+gaps[i]/2)); gaps=np.diff(pk+[pk[0]+1440])
        while len(pk)>50: i=int(np.argmin(gaps)); pk.pop((i+1)%len(pk)); gaps=np.diff(pk+[pk[0]+1440])
        ridge=np.where(K,A-cv2.medianBlur(A.astype('f4'),5),0); u=lambda i:np.array([np.cos(th[int(i)%1440]),np.sin(th[int(i)%1440])]); inn=cm(ri,6); f=np.linspace(.05,.95,60)[:,None]; J=[]
        for p in pk:
            a=ce+u(p)*base[p%1440]; sc=[(np.clip(at(ridge,o,a+(ce+u(p+q)*inn[(p+q)%1440]-a)*f),0,1.2).mean()-abs(q)*.0006,q) for q in range(-60,61,2)]; J.append(max(sc)[1])
        J=cm(np.array(J,float),2); print('lean',J.tolist()); PO=[];PI=[]
        for k in range(50):
            a0,a1=pk[k],pk[(k+1)%50]+(1440 if k==49 else 0); b0,b1=a0+J[k],a1+J[(k+1)%50]
            for q in range(3): i=round(a0+(a1-a0)*q/3)%1440; j=round(b0+(b1-b0)*q/3)%1440; PO.append(ce+u(i)*base[i]); PI.append(ce+u(j)*inn[j])
        PO,PI=np.array(PO),np.array(PI); Z=roof(sm(cv2.medianBlur(A.astype('f4'),5),1),K,o,PO,PI,F)
        Kb=h>5; T=[]
        for k in range(50):
            a,b=PO[k*3],PI[k*3]; dd=(b-a)/np.hypot(*(b-a)); nn=np.array([-dd[1],dd[0]]); row=[]; e=0
            for r in np.arange(0,6,.25):
                if at(Kb.astype('f4'),o,(a-dd*r)[None])[0]>.5: e=r
            for r in [-e+.3,-e*.5,0,1.5,3.5,7,12,20]: row.append(max(at(A,o,(a+dd*r+nn*w)[None])[0] for w in(-1,-.5,0,.5,1)))
            T.append([round(e*10)]+r1(row))
        e=np.median([t[0] for t in T]); print('fins reach',e/10,'profile',np.median(np.array(T)[:,1:],0)/10); ext=T
        # the shell of the museum and shop on the avenue side
        W=(h>3)&(h<19)&~cv2.dilate(K.astype('u1'),np.ones((3,3))).astype(bool); yy,xx=np.mgrid[0:300,0:300]; X=xx+o[0]-ce[0];Y=yy+o[1]-ce[1]; W&=(X>-117)&(X<-48)&(Y>18)&(Y<98); W=cv2.morphologyEx(W.astype('u1'),cv2.MORPH_OPEN,np.ones((5,5))); W=blob(W,ce); W=cv2.morphologyEx(W.astype('u1'),cv2.MORPH_CLOSE,np.ones((9,9)))
        g=cv2.medianBlur(A.astype('f4'),5); wt=sm(W,1.6); g=sm(np.where(W>0,g,0),1.6)/np.maximum(wt,1e-3); ct=max(cv2.findContours(W,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=len)[:,0,:]; ct=np.array(ct,float); k=np.exp(-.5*(np.arange(-6,7)/2.5)**2);k/=k.sum(); ct=np.stack([np.convolve(np.r_[ct[-6:,i],ct[:,i],ct[:6,i]],k,'valid') for i in(0,1)],1)[::3]
        N=26; cc=ct.mean(0); R=[[cc+(p-cc)*(1-q/10)**1 for q in range(11)] for p in ct]; dome=dict(p=r1(ct+o),c=r1(cc+o),h=[r1([at(g,o,np.array(q+o)[None])[0] for q in row]) for row in R]); print('dome',len(ct),'pts, top',g[W>0].max(),'area',W.sum()); out['dome']=dome
    else:
        n=144; th=np.linspace(0,2*np.pi,n,endpoint=False); ro,ri=edges(K,o,ce,th); ro=cm(ro,1); ri=cm(ri,1); U=np.stack([np.cos(th),np.sin(th)],1); PO=ce+U*ro[:,None]; PI=ce+U*ri[:,None]; Z=roof(cv2.medianBlur(A.astype('f4'),5),K,o,PO,PI,F); ext=0
    print(s[1],'y0',round(y0,1),'outer level',np.percentile(at(m,o,ce+(PO-ce)*1.04)-y0,[5,50,95]).round(1),'roof',Z.min(0).round(1),Z.max(0).round(1)); s[4:]=[r1(PO),r1(PI),r1(Z),ext,int(round(y0*10)),out.get('dome',0) if parc else 0]
json.dump(d,open(D,'w'),separators=(',',':'),ensure_ascii=False)
