"""IGN LiDAR HD: measured ground (1 m) and the height of whatever stands on it."""
import numpy as np, cv2, shapely
from common import *
from shapely.geometry import Point
from shapely.ops import unary_union
from scipy.ndimage import distance_transform_edt
OFF=10
def ground(F,river):
    M=np.load(f'{SRC}/mnt.npy')[OFF:OFF+F.ny,OFF:OFF+F.nx].copy(); gx,gy=np.meshgrid(np.arange(F.nx)+F.X0,np.arange(F.ny)+F.Y0); r=river.buffer(.6); shapely.prepare(r); w=shapely.contains_xy(r,gx.ravel(),gy.ravel()).reshape(M.shape)
    M=M[tuple(distance_transform_edt(w,return_distances=False,return_indices=True))]          # the water takes the level of the nearest bank
    M=cv2.medianBlur(M.astype('f4'),3); M=cv2.bilateralFilter(M,7,.22,2.2); return np.maximum(cv2.bilateralFilter(M,9,.16,3.),26.9).astype('f4')
class Tall:
    def __init__(t,X0,Y0): t.A=np.maximum(np.load(f'{SRC}/mnh.npy'),0); t.D=cv2.dilate(t.A,np.ones((3,3),np.uint8)); t.o=np.array([X0-OFF,Y0-OFF])
    def tree(t,q): i,j=np.round(np.asarray(q)-t.o).astype(int).T; return t.D[np.clip(j,0,t.D.shape[0]-1),np.clip(i,0,t.D.shape[1]-1)]
    def building(t,g):
        x0,y0,x1,y1=np.floor(np.array(g.bounds)-np.tile(t.o,2)).astype(int); e=g.buffer(-1.); e=e if e.area>8 else g; X,Y=np.meshgrid(np.arange(x0,x1+2),np.arange(y0,y1+2)); k=shapely.contains_xy(e,X.ravel()+t.o[0],Y.ravel()+t.o[1]); v=t.A[Y.ravel()[k],X.ravel()[k]]
        return (None if len(v)<4 else (float(np.percentile(v,80)),float(np.median(v))))
def bridges(ON,F,O,RD,EXT,log):
    """The laser ground has bridges removed, sometimes a little further than the map says: carry the deck on to its real abutment."""
    s_=(slice(OFF,OFF+F.ny),slice(OFF,OFF+F.nx)); D=np.load(f'{SRC}/mnt.npy')[s_]+np.maximum(np.load(f'{SRC}/mnh.npy')[s_],0); at=lambda A,P:A[np.clip(np.round(P[:,1]-F.Y0).astype(int),0,F.ny-1),np.clip(np.round(P[:,0]-F.X0).astype(int),0,F.nx-1)]
    deg={}; K=lambda v:(round(v[0],1),round(v[1],1)); ext=fil=0
    for p in ON:
        for v in(p[1].coords[0],p[1].coords[-1]): deg[K(v)]=deg.get(K(v),0)+1
    for n,p in enumerate(ON):
        c=[tuple(q[:2]) for q in p[1].coords]
        for e in(0,1):
            v,w=(np.array(c[0]),np.array(c[1])) if e==0 else (np.array(c[-1]),np.array(c[-2]))
            if deg.get(K(v),2)>1 or not EXT.buffer(-25).contains(Point(v)): continue
            d=(v-w)/np.hypot(*(v-w)); nn=np.array([-d[1],d[0]]); s=np.arange(0,62.); top=np.percentile([at(D,v+d*s[:,None]+nn*k) for k in(-3,-1.5,0,1.5,3)],30,axis=0); low=np.min([at(F.H,v+d*s[:,None]+nn*k) for k in(-3,0,3)],0); gap=top-low
            if gap[1:9].max()<.7 or abs(top[4]-top[0])>1.5: continue
            ok=[i for i in range(1,56) if (gap[i:i+6]<.55).all()]
            if ok and np.abs(np.diff(top[:ok[0]+1])).max(initial=0)<.8:
                q=tuple(v+d*float(ok[0]+1)); c=[q]+c[1:] if e==0 else c[:-1]+[q]; ext+=1
            else:
                L=[g.intersection(Point(v).buffer(130)) for g,nm in zip(RD.g,RD.name) if nm==p[6] and g.distance(Point(v))<130]; z=unary_union(L).buffer(p[3]+1.5).difference(shapely.LineString([v-d*400,v]).buffer(40,cap_style='flat')); shapely.prepare(z); x0,y0,x1,y1=np.array(z.bounds).astype(int) if not z.is_empty else (0,0,0,0)
                X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1)); k=shapely.contains_xy(z,X.ravel(),Y.ravel()); P=np.column_stack([X.ravel()[k],Y.ravel()[k]]); t=at(D,P); u=(np.abs(t-at(O,P))<1.6)&(t-at(F.H,P)>.6); P=P[u]; F.H[P[:,1]-F.Y0,P[:,0]-F.X0]=t[u]; fil+=1
        if c!=[tuple(q[:2]) for q in p[1].coords]: ON[n]=(p[0],shapely.LineString(c),*p[2:])
    log('bridge ends carried on',ext,'embankments kept',fil)
def steps(F,S):
    """Measured level on each side of every mapped wall (1.6 to 2.8 m away)."""
    m=(S[:,:2]+S[:,2:])/2; t=S[:,2:]-S[:,:2]; t=t/np.maximum(np.hypot(*t.T),1e-6)[:,None]; n=np.column_stack([-t[:,1],t[:,0]]); A=[[F.at(*(m+n*sg*k).T) for k in(1.6,2.2,2.8)] for sg in(1,-1)]; a,b=A[0][0]-A[1][0],A[0][2]-A[1][2]; st=a-(b-a)*1.33; ok=(np.sign(st)==np.sign(a))&(np.abs(st)>.6); lo=np.median(A[1],0); return [np.where(ok,np.median(A[0],0),lo),lo]          # a step, not a slope
def portals(F,PORT):
    """The laser smears the edge of a tunnel mouth over a few metres: make it a clean step."""
    H=F.H.copy()
    for x1,y1,x2,y2 in PORT:
        a,b=np.array([x1,y1]),np.array([x2,y2]); l=np.hypot(*(b-a)); t=(b-a)/l; n=np.array([-t[1],t[0]]); X,Y=np.meshgrid(np.arange(int(min(x1,x2))-7,int(max(x1,x2))+8),np.arange(int(min(y1,y2))-7,int(max(y1,y2))+8)); P=np.column_stack([X.ravel(),Y.ravel()]).astype(float); u=(P-a)@t; v=(P-a)@n; k=(u>-.5)&(u<l+.5)&(np.abs(v)<5); P,u,v=P[k],u[k],v[k]
        if not len(P): continue
        q=a+t*np.clip(u,1.5,l-1.5)[:,None]+n*(np.where(v>=0,5.5,-5.5))[:,None]; j,i=(P[:,1]-F.Y0).astype(int),(P[:,0]-F.X0).astype(int); g=(j>=0)&(i>=0)&(j<F.ny)&(i<F.nx); H[j[g],i[g]]=F.at(*q[g].T)
    F.H=H
