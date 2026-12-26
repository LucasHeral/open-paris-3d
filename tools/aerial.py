"""What the maps leave blank, read on the IGN aerial photographs (colour + infrared, 0.5 m): gardens, sand, car parks and yards."""
import numpy as np, cv2, shapely
from shapely.ops import unary_union
from common import *
X0,Y1,PX=ZONE[0],ZONE[1]+ZONE[3]*260,2
def ras(G,buf=0):
    im=np.zeros((ZONE[3]*520,ZONE[2]*520),np.uint8); f=lambda r:np.round((np.array(r.coords)*[1,-1]+[-X0,Y1])*PX*16-8).astype(np.int32)
    for p in shapely.get_parts(G):
        if p.geom_type=='MultiPolygon': im|=ras(p); continue
        if p.geom_type=='Polygon' and p.area>.3: cv2.fillPoly(im,[f(p.exterior)]+[f(i) for i in p.interiors],1,shift=4)
    return cv2.dilate(im,np.ones((2*buf+1,)*2,np.uint8)) if buf else im
def vec(M,mn,tol=.55):
    out=[]; cs,h=cv2.findContours(M.astype(np.uint8),cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    if h is None: return out
    w=lambda c:(c[:,0]+.5)/PX*[1,-1]+[X0,Y1]
    for i,c in enumerate(cs):
        if h[0][i][3]>=0 or len(c)<8: continue
        ho=[]; j=h[0][i][2]
        while j>=0:
            if len(cs[j])>=16: ho.append(w(cs[j]))
            j=h[0][j][0]
        p=shapely.make_valid(shapely.Polygon(w(c),ho)).buffer(.3).simplify(tol).buffer(0)
        out+=[q for q in shapely.get_parts(p) if q.geom_type=='Polygon' and q.area>mn]
    return out
def fill(EXT,bu,U,river,walk,green,spo,ponds,log):
    A=np.load(f'{SRC}/ign_rgb.npy').astype(np.int16); I=np.load(f'{SRC}/ign_irc.npy').astype(np.int16)
    known=ras(bu,1)|ras(U,2)|ras(river,2)|ras(green,0)|ras(spo,0)|ras(ponds,1); road=ras(U); side=ras(walk); near=cv2.dilate(road,cv2.getStructuringElement(2,(21,21)))
    free=(known==0)&(side==0)&(near==0)|(known==0)&(side==0)&(cv2.boxFilter((known==0).astype(np.float32),-1,(17,17))>.93)
    b=lambda v,k=5:cv2.blur(v.astype(np.float32),(k,k)); nir,red=b(I[...,2]),b(I[...,1]); nd=(nir-red)/(nir+red+1); R,G,B=b(A[...,2]),b(A[...,1]),b(A[...,0]); lum=(R+G+B)/3
    veg=(nd>.10); E=lambda k:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(k,k)); op=lambda M,k:cv2.morphologyEx(M.astype(np.uint8),cv2.MORPH_OPEN,E(k)); cl=lambda M,k:cv2.morphologyEx(M.astype(np.uint8),cv2.MORPH_CLOSE,E(k))
    veg=op(cl(veg&free,7)&free,7)>0; rest=free&~veg; sand=op(cl(rest&(R-B>24)&(lum>120),5)&rest,9)>0; tar=op(cl(rest&~sand&(lum<150)&(abs(R-B)<22),9)&(rest&~sand),17)>0
    g,s,t=vec(veg,30),vec(sand,60),vec(tar,180)
    # crowns: green, dark and rough in the photograph, one tree every seven metres
    rough=b(abs(lum-b(lum,9)),9); cn=veg&(nd>.16)&((lum<92)|(rough>7)); d=cv2.distanceTransform(op(cn,7),cv2.DIST_L2,5); rng=np.random.default_rng(4); ys,xs=np.where(d>2.2); o=rng.permutation(len(ys)); seen=set(); T=[]
    for i in o:
        x,y=xs[i]/PX+X0,Y1-ys[i]/PX; c=(int(x/6.5),int(y/6.5))
        if any((c[0]+a,c[1]+e) in seen for a in(0,) for e in(0,)): continue
        if any(abs(T[j][0]-x)+abs(T[j][1]-y)<6 for j in range(max(0,len(T)-1),len(T))): continue
        seen.add(c); T.append((x,y))
    log('read on aerial photographs: garden',round(sum(p.area for p in g)),'m2, sand',round(sum(p.area for p in s)),', car parks and yards',round(sum(p.area for p in t)),', trees',len(T))
    u=lambda L:unary_union(L).buffer(0) if L else shapely.Polygon()
    return u(g),u(s),u(t),np.array(T)
