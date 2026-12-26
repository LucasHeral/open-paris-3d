"""Step 1: circuit centreline on real streets, width, racing line."""
import networkx as nx, pickle, json
from shapely import LineString, Point, STRtree
from scipy.ndimage import gaussian_filter1d
from scipy.optimize import lsq_linear
import scipy.sparse as sp
from common import *
S = load('segment'); S = S[S.subtype=='road']
def flags(r): return {v for q in (r['road_flags'] if r['road_flags'] is not None else []) for v in q['values']}
G = nx.Graph()
for r in S.to_dict('records'):
    if r['class'] not in {'primary','secondary','tertiary','residential','unclassified'} or 'is_tunnel' in flags(r): continue
    c = [tuple(v) for v in np.round(shapely.get_coordinates(r['g']),1)]
    for a,b in zip(c,c[1:]): G.add_edge(a,b,w=np.hypot(a[0]-b[0],a[1]-b[1]))
G = G.subgraph(max(nx.connected_components(G),key=len)).copy(); N = np.array(G.nodes)
W = [(-445,-711),(-330,-612),(-126,-413),(-42,-312),(17,-239),(105,-140),(212,-7),(293,68),(418,216),(492,306),(651,495),(1033,653),(1108,688),(1088,777),
     (924,764),(668,742),(628,749),(401,658),(205,585),(147,495),(124,483),(-117,334),(-288,248),(-440,191),(-580,125),(-736,40),(-752,-97),(-754,-170),(-715,-314),(-693,-422),(-669,-582),(-495,-726)]
snap = lambda w: tuple(N[np.argmin(np.hypot(*(N-w).T))]); P = [snap(w) for w in W]; pts=[]
for a,b in zip(P,P[1:]+P[:1]):
    d=np.hypot(a[0]-b[0],a[1]-b[1])
    p=nx.shortest_path(G,a,b,'w'); l=nx.path_weight(G,p,'w')
    pts += p[:-1] if l<1.12*d+4 else [a]
    if l>=1.12*d+4: print('straight',a,b,round(l),round(d))
def resample(c,step):
    c=np.vstack([c,c[:1]]); s=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]; n=int(round(s[-1]/step)); t=np.arange(n)*s[-1]/n
    return np.column_stack([np.interp(t,s,c[:,0]),np.interp(t,s,c[:,1])])
B = load('building'); B=B[B.is_underground!=True]; bg=[g for g in B.g if g.area>25]; T=STRtree(bg)
c = resample(np.array(pts),1.0)
smooth=lambda c,s: np.column_stack([gaussian_filter1d(c[:,i],s,mode='wrap') for i in(0,1)])
def normals(c):
    t=np.roll(c,-1,0)-np.roll(c,1,0); t/=np.hypot(*t.T)[:,None]; return np.column_stack([-t[:,1],t[:,0]])
def clear(c,n,side,m=22):
    out=np.full(len(c),float(m)); 
    for i in range(0,len(c)):
        r=LineString([c[i],c[i]+n[i]*side*m])
        for k in T.query(r,'intersects'): out[i]=min(out[i],Point(c[i]).distance(r.intersection(bg[k])))
    return out
c=smooth(c,9)
for it in range(2):                       # recentre between facades
    c=resample(c,3.0); n=normals(c); L,R=clear(c,n,1),clear(c,n,-1)
    sh=np.where((L<20)|(R<20),(np.minimum(L,14)-np.minimum(R,14))/2,0); sh=gaussian_filter1d(np.clip(sh,-4,4),6,mode='wrap')
    c=smooth(c+n*sh[:,None],2.5)
c=resample(c,2.0); n=normals(c); L,R=clear(c,n,1),clear(c,n,-1)
from scipy.ndimage import minimum_filter1d
hw=gaussian_filter1d(minimum_filter1d(np.clip(np.minimum(L,R)-1.6,4.2,6.6),9,mode='wrap'),6,mode='wrap')
M=len(c); I=np.arange(M)
D=sp.csr_matrix((np.r_[np.ones(M),-2*np.ones(M),np.ones(M)],(np.r_[I,I,I],np.r_[(I-1)%M,I,(I+1)%M])),shape=(M,M))
A=sp.vstack([D@sp.diags(n[:,0]),D@sp.diags(n[:,1]),sp.eye(M)*.0015]).tocsr(); b=-np.r_[D@c[:,0],D@c[:,1],np.zeros(M)]
off=lsq_linear(A,b,bounds=(-(hw-1.35),hw-1.35),max_iter=200).x
rl=c+n*off[:,None]
k=lambda c:(lambda a,b:(a[:,0]*b[:,1]-a[:,1]*b[:,0])/np.hypot(*a.T)**3)((np.roll(c,-1,0)-np.roll(c,1,0))/4,(np.roll(c,-1,0)-2*c+np.roll(c,1,0))/4)
print('n',M,'len',M*2,'hw',hw.min(),hw.mean(),'clear min',L.min(),R.min(),'Rmin centre',1/abs(k(c)).max(),'Rmin line',1/abs(k(rl)).max())
print('simple',LineString(np.vstack([c,c[:1]])).is_simple)
roads=S[S.name.notna()&S['class'].isin(['primary','secondary','tertiary','residential'])]; RT=STRtree(roads.g.values); nm=roads.name.values
st=[]
for i in range(0,M,1):
    d=n[i]; tan=np.array([d[1],-d[0]]); best=None
    for q in RT.query(Point(c[i]).buffer(16)):
        g=roads.g.values[q]; s=g.project(Point(c[i])); a,b2=g.interpolate(max(0,s-3)),g.interpolate(s+3); v=np.array([b2.x-a.x,b2.y-a.y]); v/=np.hypot(*v)+1e-9
        sc=g.distance(Point(c[i]))+25*(1-abs(v@tan)); best=min(best or (1e9,''),(sc,nm[q]))
    st.append(best[1] if best else (st[-1] if st else ''))
for i in range(M):                         # drop blips
    w=[st[(i+j)%M] for j in range(-14,15)]; st[i]=max(set(w),key=w.count)
prev=None
for i,s in enumerate(st):
    if s!=prev: print(i*2,s,c[i].astype(int)); prev=s
pickle.dump(dict(c=c,n=n,hw=hw,off=off,street=st),open(f'{SRC}/track.pkl','wb'))
z=dem_raw(c[:,0],c[:,1]); print('dem',z.min(),z.max(),[round(v) for v in z[::120]])
