"""Ground levels to the metre: surveyed heights spread over the ground without ever crossing a retaining wall, so that
an upper street and the embankment road below it keep their own level."""
import numpy as np, shapely, pandas as pd
from shapely import STRtree
from scipy.ndimage import median_filter
from common import *

def survey():
    d=pd.read_parquet(f'{SRC}/od/niv.parquet'); g=next(x for x in('geo_shape','geom','geo_point_2d') if x in d and isinstance(d[x].iloc[0],bytes))
    q=shapely.get_coordinates(shapely.transform(shapely.from_wkb(d[g].values),proj)); a=d.altitude_en_metre.values.astype(float); k=(a>24)&(a<110); return q[k],a[k]
def segments(gs):
    """Every elementary segment of a set of lines or outlines."""
    c,i=shapely.get_coordinates(shapely.get_parts(gs),return_index=True); k=i[1:]==i[:-1]; s=np.column_stack([c[:-1][k],c[1:][k]]); return s[np.hypot(s[:,2]-s[:,0],s[:,3]-s[:,1])>.15]
class Field:
    def __init__(f,X0,Y0,X1,Y1,base):          # nodes on whole metres
        f.X0,f.Y0=X0,Y0; f.nx,f.ny=X1-X0+1,Y1-Y0+1; f.base=base.astype('f4')
    def edges(f,S):
        """Links between neighbouring nodes that a wall cuts."""
        bx=np.zeros((f.ny,f.nx-1),bool); by=np.zeros((f.ny-1,f.nx),bool); x1,y1,x2,y2=(S-[f.X0,f.Y0,f.X0,f.Y0]).T
        for a1,b1,a2,b2,B,T in((x1,y1,x2,y2,bx,0),(y1,x1,y2,x2,by,1)):      # rows, then columns
            lo,hi=np.ceil(np.minimum(b1,b2)).astype(int),np.floor(np.maximum(b1,b2)).astype(int); n=np.maximum(0,hi-lo+1); o=np.repeat(np.arange(len(n)),n)
            if not len(o): continue
            k=lo[o]+(np.arange(len(o))-np.repeat(np.r_[0,np.cumsum(n)[:-1]],n)); t=(k-b1[o])/(b2[o]-b1[o]+1e-12); a=np.floor(a1[o]+(a2[o]-a1[o])*t).astype(int)
            ok=(k>=0)&(a>=0)&(k<(f.nx if T else f.ny))&(a<(f.ny-1 if T else f.nx-1)); (by.__setitem__((a[ok],k[ok]),True) if T else bx.__setitem__((k[ok],a[ok]),True))
        return ~bx,~by
    def spread(f,q,a,S,it=26,al=.93,rounds=3):
        ox,oy=f.edges(S); i=np.round(q[:,0]-f.X0).astype(int); j=np.round(q[:,1]-f.Y0).astype(int); k=(i>=0)&(j>=0)&(i<f.nx)&(j<f.ny); i,j,a,q=i[k],j[k],a[k].astype('f4'),q[k]; keep=np.ones(len(a),bool)
        deg=np.zeros((f.ny,f.nx),'f4'); deg[:,1:]+=ox; deg[:,:-1]+=ox; deg[1:]+=oy; deg[:-1]+=oy; g=al/np.maximum(deg,1)
        for r in range(rounds):
            P0=np.zeros((f.ny,f.nx),'f4'); W0=np.zeros_like(P0); np.add.at(P0,(j[keep],i[keep]),a[keep]-40); np.add.at(W0,(j[keep],i[keep]),1); P,W=P0.copy(),W0.copy()
            for _ in range(it):
                out=[]
                for Z,Z0 in((P,P0),(W,W0)):
                    N=np.zeros_like(Z); N[:,1:]+=Z[:,:-1]*ox; N[:,:-1]+=Z[:,1:]*ox; N[1:]+=Z[:-1]*oy; N[:-1]+=Z[1:]*oy; out.append(Z0+N*g)
                P,W=out
            H=P/np.maximum(W,1e-9)+40; d=a-H[j,i]
            if r<rounds-1: keep&=(d<.3)&(d>-.75)          # tops of parapets and kerbstones are not ground
        w=np.clip(W/.05,0,1); f.W=W; f.H=H*w+f.base*(1-w); return f.H
    def at(f,x,y):
        x=np.clip(np.asarray(x)-f.X0,0,f.nx-1.001); y=np.clip(np.asarray(y)-f.Y0,0,f.ny-1.001); i,j=x.astype(int),y.astype(int); u,v=x-i,y-j; H=f.H; a=np.stack([H[j,i],H[j,i+1],H[j+1,i],H[j+1,i+1]]); m=(a[0]*(1-u)+a[1]*u)*(1-v)+(a[2]*(1-u)+a[3]*u)*v
        return np.where(a.max(0)-a.min(0)>.8,H[np.round(y).astype(int),np.round(x).astype(int)],m)
def sides(S,q,a,R=5.,off=.25):
    """Median surveyed level on each side of every wall segment."""
    from scipy.spatial import cKDTree
    T=cKDTree(q); m=(S[:,:2]+S[:,2:])/2; t=S[:,2:]-S[:,:2]; l=np.hypot(*t.T); n=np.column_stack([-t[:,1],t[:,0]])/l[:,None]; dd,ii=T.query(m,k=24,distance_upper_bound=R); ok=np.isfinite(dd); v=q[np.minimum(ii,len(q)-1)]-m[:,None]; s=(v*n[:,None]).sum(2); al=np.abs((v*(t/l[:,None])[:,None]).sum(2)); A=a[np.minimum(ii,len(q)-1)]; o=[]
    for sg in(1,-1):
        k=ok&(s*sg>off)&(al<l[:,None]/2+2.5); o.append(np.nanmedian(np.where(k,A,np.nan),1)); 
    return np.array(o),n,l

# ------------------------------------------------ bridges ('o') and tunnels ('u'): surfaces with a level of their own
def pieces(r,flag):
    """Parts of a road segment that carry a flag (flags may cover only a stretch of it)."""
    L=[]
    for q in (r['road_flags'] if r['road_flags'] is not None else []):
        if flag in q['values']:
            b=q.get('between'); a,c=(float(b[0]),float(b[1])) if b is not None and len(b)==2 else (0.,1.); g=shapely.ops.substring(r['g'],a,c,normalized=True)
            if g.geom_type=='LineString' and g.length>1: L.append(g)
    return L
def decks(P,F,q,a,EXT,polys,tess):
    """P: list of (kind, line, half road, half total). Returns drawable components with their own height grids."""
    from scipy.spatial import cKDTree
    import networkx as nx, shapely.ops
    out=[]; stats=dict(ok=0,dropped=0); KQ=cKDTree(q)
    for kind in 'ou':
        S=[p for p in P if p[0]==kind and EXT.buffer(-25).contains(p[1])]; key=lambda v:(round(v[0],1),round(v[1],1)); G=nx.Graph()
        for i,(_,g,_,_) in enumerate(S): G.add_edge(key(g.coords[0]),key(g.coords[-1]),i=i) if not G.has_edge(key(g.coords[0]),key(g.coords[-1])) else G[key(g.coords[0])][key(g.coords[-1])].setdefault('x',[]).append(i)
        CC=[set(c) for c in nx.connected_components(G)]
        if kind=='o':      # the two carriageways of one bridge share one deck
            inf=[]
            for cc in CC:
                l=max((S[d['i']][1] for *_,d in G.subgraph(cc).edges(data=True)),key=lambda q:q.length); v=np.subtract(l.coords[-1],l.coords[0]); u=shapely.union_all([S[d['i']][1] for *_,d in G.subgraph(cc).edges(data=True)]); inf.append((u,v/np.hypot(*v),u.length,float(np.median([F.at(*k) for k in cc]))))
            for i in range(len(CC)-1,-1,-1):
                for j in range(i):
                    a_,b_=inf[i],inf[j]
                    if a_[2]>45 and b_[2]>45 and abs(a_[1]@b_[1])>.985 and a_[0].distance(b_[0])<19 and a_[0].hausdorff_distance(b_[0])<34: CC[j]|=CC[i]; CC.pop(i); break
        for cc in CC:
            sub=G.subgraph(cc); ids=[j for *_,d in sub.edges(data=True) for j in [d['i'],*d.get('x',[])]]; L=[S[i] for i in ids]
            if sum(l[1].length for l in L)<(9 if kind=='o' else 14): continue
            pt=[];idx={};nb=[];wd=[]; free={}
            for _,g,hw,ht in L:
                n=max(2,int(g.length/3)+1); c=shapely.get_coordinates(shapely.line_interpolate_point(g,np.linspace(0,g.length,n))); pr=None
                for m,v in enumerate(c):
                    k=key(v) if m in(0,n-1) else None
                    if k is not None and k in idx: j=idx[k]
                    else:
                        j=len(pt); pt.append(v); nb.append(set()); wd.append(ht)
                        if k is not None: idx[k]=j
                    if pr is not None and pr!=j: nb[pr].add(j); nb[j].add(pr)
                    pr=j
                for k,v,w in((key(c[0]),c[0],c[1]),(key(c[-1]),c[-1],c[-2])):
                    if sub.degree(k)==1 and not sub[k][list(sub[k])[0]].get('x'): d=v-w; free[idx[k]]=(v,d/np.hypot(*d),ht)
            pt=np.array(pt); N=len(pt)
            if not free: stats['dropped']+=1; continue
            fix=np.full(N,np.nan); bad=0; ends=[]
            for j,(v,d,ht) in free.items():
                h=np.median([F.at(*(v+d*s)) for s in(2.5,4,5.5)]); fix[j]=h; inn=np.median([F.at(*(v-d*s)) for s in(3,5,7)]); ends.append((v,d,ht)); bad+=kind=='u' and inn-h<3.2
            if kind=='u' and bad: stats['dropped']+=1; stats.setdefault('why',[]).append((round(sum(l[1].length for l in L)),[(round(float(e[0][0])),round(float(e[0][1])),round(float(fix[j]),1),round(float(np.median([F.at(*(e[0]-e[1]*s)) for s in(3,5,7)])),1)) for j,e in free.items()])); continue
            def relax(h,fx,it):
                A=np.array([(i,j) for i in range(N) for j in nb[i]]); dg=np.bincount(A[:,0],minlength=N)
                for _ in range(it): m=np.bincount(A[:,0],h[A[:,1]],N)/np.maximum(dg,1); h=np.where(fx==fx,fx,m)
                return h
            # straight ramp between the ends, by solving for the mean of the neighbours
            import scipy.sparse as sp, scipy.sparse.linalg as sl
            def solve(fx):
                R,C,V,b=[],[],[],np.zeros(N)
                for i in range(N):
                    if fx[i]==fx[i]: R.append(i);C.append(i);V.append(1.);b[i]=fx[i]
                    else:
                        R.append(i);C.append(i);V.append(len(nb[i])+1e-6); b[i]=1e-6*np.nanmean(fx)
                        for j in nb[i]: R.append(i);C.append(j);V.append(-1.)
                return sl.spsolve(sp.csr_matrix((V,(R,C)),(N,N)),b)
            h=solve(fix)
            if kind=='o':       # surveyed deck levels, when there are some
                fx=fix.copy()
                for i,l in enumerate(KQ.query_ball_point(pt,5)):
                    z=a[l]; z=z[np.abs(z-h[i])<2.6]
                    if fx[i]!=fx[i] and len(z)>=3: fx[i]=np.percentile(z,60)
                h=relax(solve(fx),fix,3)
            else:
                cap=F.at(pt[:,0],pt[:,1])-5.3; de=cKDTree(np.array([e[0] for e in ends])).query(pt)[0]; h=relax(np.where(de>12,np.minimum(h,cap),h),fix,14)
            Pt=shapely.union_all([g.buffer(ht,cap_style='flat',join_style='round',quad_segs=3) for _,g,_,ht in L]).buffer(.05).simplify(.08); Pr=shapely.union_all([g.buffer(hw,cap_style='flat',quad_segs=3) for _,g,hw,_ in L]).buffer(.05).simplify(.08)
            if kind=='o' and nx.number_connected_components(sub)>1: Pt=Pt.buffer(11,join_style='mitre').buffer(-11,join_style='mitre').buffer(0); Pr=Pr.buffer(14,join_style='mitre').buffer(-14,join_style='mitre').buffer(0).intersection(Pt)
            if kind=='u': tip=[shapely.LineString([v-d*.4,v+d*.7]).buffer(ht,cap_style='flat') for v,d,ht in ends]; Pt=Pt.union(shapely.union_all(tip)).buffer(0); Pr=Pt
            ext=shapely.union_all([shapely.LineString([v-d*.5,v+d*6]).buffer(ht,cap_style='flat') for v,d,ht in ends]); T=cKDTree(pt)
            def hat(xy,T=T,h=h,pt=pt):
                xy=np.atleast_2d(xy); dd,ii=T.query(xy,k=min(3,len(pt))); dd=dd.reshape(len(xy),-1); ii=ii.reshape(len(xy),-1); w=1/(dd**2+.3)**1.5; return (h[ii]*w).sum(1)/w.sum(1)
            Z=Pt.union(ext).buffer(1.6); x0,y0,x1,y1=[int(v) for v in(np.floor(Z.bounds[0]/2)*2,np.floor(Z.bounds[1]/2)*2,np.ceil(Z.bounds[2]/2)*2,np.ceil(Z.bounds[3]/2)*2)]; gx,gy=np.meshgrid(np.arange(x0,x1+1,2),np.arange(y0,y1+1,2)); g=np.column_stack([gx.ravel(),gy.ravel()]).astype(float); shapely.prepare(Z); inz=shapely.contains_xy(Z,g[:,0],g[:,1]); hz=np.zeros(len(g)); hz[inz]=hat(g[inz]); e_=inz&~shapely.contains_xy(Pt.buffer(1.0),g[:,0],g[:,1]); 
            for v,d,ht in ends:             # the approach outside follows the ground
                s=(g-v)@d; k=inz&(s>0)&(s<7)&(np.abs((g-v)@np.array([-d[1],d[0]]))<ht+2); hz[k]=F.at(g[k,0]-0,g[k,1]-0); hz[k]=np.clip(hz[k],hat(g[k])-.6,hat(g[k])+.6)
            grid=np.where(inz,np.round(hz*100),0).astype('<u2').reshape(gx.shape)
            wall=[]
            for ring in shapely.get_parts(Pt):
                for r_ in [ring.exterior,*ring.interiors]:
                    c=np.array(shapely.segmentize(r_,6).coords); 
                    for p1,p2 in zip(c[:-1],c[1:]):
                        m=(p1+p2)/2; t=p2-p1; l=np.hypot(*t)
                        if l<.05 or any(abs((m-v)@d)<.95 and np.hypot(*(m-v))<ht+(1 if nx.number_connected_components(sub)<2 else 12) and abs(t@d)/l<.45 for v,d,ht in ends): continue
                        h1,h2=hat([p1,p2]); wall.append([*p1,*p2,h1,h2,*F.at([p1[0],p2[0]],[p1[1],p2[1]])])
            out.append(dict(k=kind,x=x0,y=y0,nx=gx.shape[1],ny=gx.shape[0],h=grid,poly=Pt,road=Pr,hat=hat,wall=np.array(wall),ends=ends)); stats['ok']+=1
    for d in out:          # a wall never crosses the road of the tunnel next to it
        if d['k']!='u' or not len(d['wall']): continue
        w=d['wall']; m=(w[:,:2]+w[:,2:4])/2; keep=np.ones(len(w),bool)
        for e in out:
            if e is d or e['k']!='u': continue
            z=e['poly'].buffer(-.45); shapely.prepare(z); k=shapely.contains_xy(z,m[:,0],m[:,1])
            if k.any(): keep[k]&=np.abs(e['hat'](m[k])-w[k][:,4])>3.5
        d['wall']=w[keep]
    return out,stats
