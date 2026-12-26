"""Step 2: the whole window -> chunked ground, buildings, street furniture, road graph, addresses.
Sources: Overture/OpenStreetMap, Ville de Paris open data (trottoirs, passages pietons, stationnement, feux, eclairage, arbres, volumes batis, nivellement)."""
import pickle, json, base64, sys, time
import pandas as pd
from multiprocessing import Pool
from shapely import LineString, Polygon, MultiPolygon, Point, STRtree, box
from shapely.ops import unary_union
from scipy.ndimage import percentile_filter, gaussian_filter
from scipy.spatial import cKDTree
from common import *
from levels import *
import places as PL
import shapely.ops, warnings, hashlib; warnings.filterwarnings('ignore')
t0=time.time(); log=lambda *a: print(f'[{time.time()-t0:5.1f}s]',*a,flush=True)
rng=np.random.default_rng(16); b64=lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
K=pickle.load(open(f'{SRC}/track.pkl','rb')); c,n,hw,off=K['c'],K['n'],K['hw'],K['off']; M=len(c)
CH=260; X0,Y0,NX,NY=ZONE; ONLY=set(map(int,os.environ['ONLY'].split(','))) if os.environ.get('ONLY') else None; X1,Y1=X0+NX*CH,Y0+NY*CH; ST=10; SC=.06
EXT=box(X0,Y0,X1,Y1); line=LineString(np.vstack([c,c[:1]]))
def od(f):
    d=pd.read_parquet(f'{SRC}/od/{f}.parquet'); g=next(x for x in ('geo_shape','geom','geo_point_2d') if x in d and isinstance(d[x].iloc[0],bytes))
    d['g']=shapely.transform(shapely.from_wkb(d[g].values),proj); return d
poly=lambda gs: [shapely.make_valid(g) for g in gs if g is not None and g.geom_type.endswith('Polygon')]
def polys(g):
    for q in shapely.get_parts(g):
        if q.geom_type=='Polygon':
            if q.area>.03: yield q
        elif q.geom_type in('MultiPolygon','GeometryCollection'): yield from polys(q)
TR=unary_union([Polygon([c[i]+n[i]*hw[i],c[(i+1)%M]+n[(i+1)%M]*hw[(i+1)%M],c[(i+1)%M]-n[(i+1)%M]*hw[(i+1)%M],c[i]-n[i]*hw[i]]).buffer(.05) for i in range(M)])
# ------------------------------------------------ terrain
gx,gy=np.arange(X0,X1+1,ST),np.arange(Y0,Y1+1,ST); GX,GY=np.meshgrid(gx,gy); raw=dem_raw(GX.ravel(),GY.ravel()).reshape(GX.shape)
IN=load('infrastructure'); LU=load('land_use'); LD=load('land')
W=load('water'); river=unary_union([g for a,g in zip(W['class'],W.g) if a=='river' and g.geom_type.endswith('Polygon')]).intersection(EXT).buffer(0)
wet=shapely.contains_xy(river.buffer(12),GX.ravel(),GY.ravel()).reshape(GX.shape); lo=percentile_filter(np.where(wet,60,raw),18,size=11); w=(~wet)+1e-6
H=np.maximum(gaussian_filter(lo*w,5)/gaussian_filter(w,5),31.5)
NV=od('niv'); q=shapely.get_coordinates(NV.g.values); na=NV.altitude_en_metre.values.astype(float); ok=(na>24)&(na<110); ci=np.round((q[:,0]-X0)/ST).astype(int); cj=np.round((q[:,1]-Y0)/ST).astype(int); ok&=(ci>=0)&(ci<len(gx))&(cj>=0)&(cj<len(gy))
cell=pd.DataFrame(dict(i=ci[ok],j=cj[ok],a=na[ok])).groupby(['j','i']).a.quantile(.65).reset_index(); val=np.zeros_like(H); wt=np.zeros_like(H); val[cell.j,cell.i]=cell.a; wt[cell.j,cell.i]=1
nr=gaussian_filter(val*wt,1.5)/np.maximum(gaussian_filter(wt,1.5),1e-9); wt[(np.abs(val-nr)>2.2)&(wt>0)]=0
S1=gaussian_filter(wt,1.8); L1=gaussian_filter(val*wt,1.8)/np.maximum(S1,1e-9); S2=gaussian_filter(wt,7.); L2=gaussian_filter(val*wt,7.)/np.maximum(S2,1e-9); k1=np.clip(S1/.06,0,1); k2=np.clip(S2/.01,0,1)
H=np.maximum(gaussian_filter(L1*k1+(1-k1)*(L2*k2+(1-k2)*H),.9),30.5)
# to the metre, without crossing retaining walls or tunnel mouths
S=load('segment'); RD=S[S.subtype=='road']; RD=RD[RD.g.apply(lambda g: g.intersects(EXT))]
wid={'primary':6.6,'secondary':6.0,'tertiary':4.8,'residential':3.6,'unclassified':3.6,'living_street':3,'trunk':7,'motorway':7,'service':2}; ON=[];UN=[]
for r in RD.to_dict('records'):
    if r['class'] in wid:
        ON+=[('o',g,wid[r['class']],wid[r['class']]+(2.4 if r['class'] not in('trunk','motorway') else .8),r['id'],r['class'],r['name']) for g in pieces(r,'is_bridge')]
        if r['class'] not in('service','residential','living_street','unclassified'): UN+=[('u',g,wid[r['class']]-.6,wid[r['class']]+.4,r['id'],r['class'],r['name']) for g in pieces(r,'is_tunnel')]
sq,sa=survey(); onp=unary_union([p[1].buffer(p[3]+.5,cap_style='flat') for p in ON]); shapely.prepare(onp); kq=~shapely.contains_xy(onp,sq[:,0],sq[:,1]); sq1,sa1=sq[kq],sa[kq]
mu=pd.read_parquet(f'{SRC}/od/mu.parquet',columns=['geo_shape']); ML=shapely.transform(shapely.from_wkb(mu.geo_shape.values),proj); MS=np.vstack([segments(ML),segments(IN.g[IN['class'].isin(['retaining_wall','city_wall'])].values)]); sd_,_,sl_=sides(MS,sq1,sa1); BW=MS[np.abs(sd_[0]-sd_[1])>.7]
deg_={}
for p in UN:
    for v in(p[1].coords[0],p[1].coords[-1]): k=(round(v[0],1),round(v[1],1)); deg_[k]=deg_.get(k,0)+1
PORT=[]
for p in UN:
    c_=np.array(p[1].coords)
    for v,w_ in((c_[0],c_[1]),(c_[-1],c_[-2])):
        if deg_[(round(v[0],1),round(v[1],1))]==1: d_=(w_-v)/np.hypot(*(w_-v)); n_=np.array([-d_[1],d_[0]])*(p[3]+1.5); PORT.append([*(v-n_),*(v+n_)])
PORT=np.array(PORT or [[1e7,1e7,1e7+1,1e7]],float); BAR=np.vstack([BW,PORT]); hs_=f"{SRC}/field-{hashlib.md5(BAR.tobytes()+H.tobytes()).hexdigest()[:10]}.npy"
gx1,gy1=np.meshgrid(np.arange(X0,X1+1),np.arange(Y0,Y1+1)); up=lambda A,st:map_coordinates(A,[(gy1-Y0)/st,(gx1-X0)/st],order=1,mode='nearest').astype('f4'); F=Field(X0,Y0,X1,Y1,np.zeros((1,1)))
if os.path.exists(hs_): F.H=np.load(hs_); 
else:
    F4=Field(X0//4,Y0//4,X1//4,Y1//4,H0:=up(H,10)[::4,::4]); F4.spread(sq1/4,sa1,BAR/4,it=60,al=.975,rounds=2); F.base=up(F4.H,4); F.spread(sq1,sa1,BAR); np.save(hs_,F.H)
import laser; O_=F.H; F.H=laser.ground(F,river); laser.bridges(ON,F,O_,RD,EXT,log); laser.portals(F,PORT); sd_=laser.steps(F,MS); BW=MS[np.abs(sd_[0]-sd_[1])>.7]; TL=laser.Tall(X0,Y0); H=F.H[::ST,::ST].astype(float)
hz=F.at; log('terrain',H.min().round(1),H.max().round(1),'survey points',len(sa1),'level walls',len(BW),round(np.hypot(*(BW[:,2:]-BW[:,:2]).T).sum()),'m')
DK,dst=decks([p[:4] for p in ON+UN],F,sq,sa,EXT,None,None); log('bridges and tunnels',{k:v for k,v in dst.items() if k!='why'})
OP=unary_union([d['poly'] for d in DK if d['k']=='o']+[]); UP=unary_union([d['poly'] for d in DK if d['k']=='u']+[])
# ------------------------------------------------ buildings
B=load('building'); B['name']=[v if isinstance(v,str) else '' for v in B.name]; parts={}; nn=lambda v: v is not None and v==v
for r in load('building_part').to_dict('records'): parts.setdefault(r['building_id'],[]).append(r)
rec=[]
for r in B.to_dict('records'):
    if r['is_underground']==True or r['name']=='Tour Eiffel' or np.hypot(r['g'].centroid.x+2422,r['g'].centroid.y+1785)<26: continue   # the shell by the Parc is drawn by stades.py
    src=[r]; sta=next((n for n,(x_,y_) in PL.STADE.items() if r['class']=='stadium' and r['g'].area>1200 and np.hypot(r['g'].centroid.x-x_,r['g'].centroid.y-y_)<25),'')
    if r['id'] in parts and r['has_parts'] and not sta:
        pa=[q for q in parts[r['id']] if q['is_underground']!=True and nn(q['height'])|nn(q['num_floors'])]
        if sum(q['g'].area for q in pa)>.6*r['g'].area: src=pa
    for q in src:
        fl=q['num_floors'] if nn(q['num_floors']) else r['num_floors'] if nn(r['num_floors']) else None; h=q['height'] if nn(q['height']) else r['height'] if nn(r['height']) and len(src)==1 else None
        for g in polys(q['g']):
            if g.area>=14 and EXT.contains(g): rec.append([g,fl,h,q['min_height'] if nn(q['min_height']) else 0,r['name'] or ('église' if r['class'] in('church','cathedral','chapel') else ''),r['class'],r['facade_material'],r['roof_shape'],sta])
VB=od('vol'); vg=shapely.make_valid(VB.g.values); vf=VB.h_et_max.values.astype(float); G=np.array([r[0] for r in rec]); qa,qb=STRtree(vg).query(G,'intersects'); ar=shapely.area(shapely.intersection(shapely.make_valid(G[qa]),vg[qb])); offi={}
for a,b_,x in zip(qa,qb,ar):
    if vf[b_]==vf[b_]: offi.setdefault(a,[]).append((vf[b_],x))
nof=0
for a,l in offi.items():
    A=sum(x for _,x in l)
    if A<.35*G[a].area: continue
    l.sort(); t=0
    for f_,x in l:
        t+=x
        if t>=.6*A: break
    if rec[a][2] is None: rec[a][1]=f_+1; rec[a][2]=1.2+(f_+1)*3.15; nof+=1
TW=TR.buffer(1.3); shapely.prepare(TW)
for r in rec:
    if TW.intersects(r[0]): r[0]=max(polys(r[0].difference(TW)),key=lambda q:q.area,default=None)
rec=[r for r in rec if r[0] is not None and r[0].area>=14]; G=np.array([r[0] for r in rec]); BT=STRtree(G); mh=np.array([r[3] for r in rec]); log('buildings',len(rec),'official storeys',nof)
MON={'Palais de Chaillot','Palais de Tokyo',"Musée d'Art Moderne de Paris","Palais d'Iéna","Palais de l'Alma",'Arc de Triomphe','Grand Palais'}
ri=[];pts=[];own=[];eid=[];nest=0;R_=[]
for i,(g,*_) in enumerate(rec):
    q=shapely.geometry.polygon.orient(g.simplify(.35)); q=q if q.geom_type=='Polygon' and not q.is_empty else shapely.geometry.polygon.orient(g); R=np.array(q.exterior.coords)[:-1]; R_.append((R,q)); nx_=np.roll(R,-1,0); t=nx_-R; l=np.hypot(*t.T)+1e-9; nrm=np.column_stack([t[:,1],-t[:,0]])/l[:,None]
    for f in(.25,.5,.75): pts.append(R+t*f+nrm*.7); own.append(np.full(len(R),i)); eid.append(np.arange(len(R)))
P=np.vstack(pts); own=np.concatenate(own); eid=np.concatenate(eid); a,b=BT.query(shapely.points(P),'intersects'); k=(b!=own[a])&(mh[b]<4); hits={}
for x in np.unique(a[k]): z_=(own[x],eid[x]); hits[z_]=hits.get(z_,0)+1
PH=np.load(f'{SRC}/pano/styles.npz'); PT=cKDTree(PH['c']); CC=np.array([[*shapely.get_coordinates(g.centroid)[0]] for g in G]); hB=np.array([(r[2] or (r[1] or 6)*3.15) for r in rec]); near_=PT.query(CC,k=9,distance_upper_bound=90); own_p=PT.query(CC,distance_upper_bound=1.2)
def look(i,g,fl,h,name,cl,mat,rng_):
    """style code and tint of a building: mapped material first, then its photograph, then what its neighbours of the same height look like"""
    d,j=own_p[0][i],own_p[1][i]; tint=PH['t'][j] if np.isfinite(d) else None; k=int(PH['k'][j]) if np.isfinite(d) else -1; fl_=fl or h/3.1
    if k<0:
        w=np.zeros(8); dd,jj=near_[0][i],near_[1][i]
        for d2,q in zip(dd,jj):
            if np.isfinite(d2) and PH['k'][q]>=0: w[PH['k'][q]]+=1/(8+d2)*np.exp(-abs(PH['h'][q]-h)/4)
        k=int(rng_.choice(8,p=w/w.sum())) if w.sum()>.02 else (0 if 15<h<27 and g.area<900 else 7 if h<15 else 1)
        if tint is None: q=[j2 for d2,j2 in zip(dd,jj) if np.isfinite(d2)]; tint=PH['t'][q[int(rng_.integers(len(q)))]] if q else np.ones(3)
    if h>29 or fl_>9.5: k=6 if cl in('office','commercial') or 'Tour ' in name else 1 if k in(0,7,2) else k
    if cl in('office','commercial') and k==0 and g.area>1500: k=6 if h>18 else 1
    if cl in('school','kindergarten','college') and k in(0,7) and rng_.random()<.45: k=4
    if mat=='brick': k=4
    elif mat=='glass': k=6
    elif mat=='concrete': k=1
    elif mat in('stone','plaster') and k in(1,6,4): k=0 if mat=='stone' else 7
    if k in(0,5) and h<11: k=8 if g.area<420 else 7
    if k==7 and h<11.5 and g.area<300: k=8
    return k,[int(np.clip(round(v*100),60,125)) for v in tint]
lz=[TL.building(r[0]) for r in rec]; ok_=[(r[2]-z[0]) for r,z in zip(rec,lz) if r[2] and z and z[0]>4]; of_=float(np.median(ok_)); log('mapped height minus laser height',round(of_,2),'spread',np.percentile(ok_,[5,25,75,95]).round(1),'of',len(rec)); fx=[0,0]
for r,z in zip(rec,lz):
    if not z or r[4] in MON or r[8]: continue
    if r[2] is None and z[0]>2.4: r[2]=round(max(2.6,z[0]+of_),1); r[1]=None; fx[0]+=1
    elif r[2] and z[0]>2.4 and abs(r[2]-z[0]-of_)>3.5 and r[0].area>60 and not r[3]: r[2]=round(max(2.6,z[0]+of_),1); r[1]=None; fx[1]+=1
log('heights taken from the laser',fx[0],'corrected',fx[1],'nothing standing there',sum(z is not None and z[0]<1.2 for z in lz))
bch={}; est=0; rng2=np.random.default_rng(5); SO=[]; nst={}
for i,(g,fl,h,m0,name,cl_,mat_,rsh_,sta_) in enumerate(rec):
    if h is None: est+=1; fl=fl or (6 if g.area>130 else 2+int(rng.integers(0,3))); h=1+fl*3.15
    r_=rng.random(); st=3 if name in MON else 1 if h>33 or (fl or 0)>10 or 'Radio' in name or 'Tour ' in name else 2 if h<9 else 1 if (g.area>900 and r_<.35) or r_<.12 else 0
    if st<3 and h>=6.5 and g.area>30 or st==1: st,tin=look(i,g,fl,h,name,cl_,mat_,rng2)
    elif st==3: tin=[100,100,100]
    else: tin=look(i,g,fl,h,name,cl_,mat_,rng2)[1]
    if cl_ in('church','cathedral','chapel') and h>6: st=10
    if sta_: st=9
    nst[st]=nst.get(st,0)+1
    R,q=R_[i]; pw=''.join('1' if hits.get((i,e),0)>=2 else '0' for e in range(len(R))); cc=R.mean(0); key=int((cc[0]-X0)//CH)+NX*int((cc[1]-Y0)//CH)
    o=[st,round(h*10),round(m0*10),round(float(hz(R[:,0],R[:,1]).min())*10),[int(round(v*10)) for p in R for v in p],pw]
    ho=[[int(round(v*10)) for p in list(shapely.geometry.polygon.orient(Polygon(x)).exterior.coords)[:-1] for v in p] for x in q.interiors if Polygon(x).area>25]
    o.append(ho); o.append(tin)
    if sta_: SO.append((sta_,g,key))
    bch.setdefault(key,[]).append(o)
log('height still estimated',est,'styles',nst)
# carriage doors (survey) and front doors (official address points) on the walls where they are
import pyarrow.parquet as pq_
ORD=[]; 
for i,(g,*_) in enumerate(rec): cc=R_[i][0].mean(0); ORD.append(int((cc[0]-X0)//CH)+NX*int((cc[1]-Y0)//CH))
pos={}; PI=[]
for i,k in enumerate(ORD): PI.append((k,pos.get(k,0))); pos[k]=pos.get(k,0)+1
WS=[];WO=[]
for i,(R,q) in enumerate(R_):
    if mh[i]>3: continue
    for e in range(len(R)):
        a_,b_=R[e],R[(e+1)%len(R)]
        if np.hypot(*(b_-a_))>2.2 and hits.get((i,e),0)<2: WS.append(LineString([a_,b_])); WO.append((i,e))
WT=STRtree(WS); DO={}; pcg=shapely.transform(shapely.from_wkb(pq_.read_table(f'{SRC}/od/pc.parquet',columns=['geo_shape']).column('geo_shape').to_pylist()),proj)
def putdoor(p,w,ty,lim):
    j=WT.nearest(Point(p)); 
    if WS[j].distance(Point(p))>lim: return 0
    L=WS[j].length; w=min(w,L-.5); s=float(np.clip(WS[j].project(Point(p)),w/2+.25,L-w/2-.25)); D=DO.setdefault(WO[j],[])
    if any(s-w/2<b+.6 and s+w/2>a-.6 for a,b,_ in D): return 0
    D.append((s-w/2,s+w/2,ty)); return 1
rds=unary_union([g for c_,g in zip(RD['class'],RD.g) if c_ in wid]); n1=n2=0
for g in (q for m in pcg for q in polys(m)):
    if not EXT.contains(g): continue
    c_=np.array(g.exterior.coords)[:-1]; m_=(c_+np.roll(c_,-1,0))/2; k=int(np.argmin(shapely.distance(shapely.points(m_),WT.geometries[WT.nearest(shapely.points(m_))]))); n1+=putdoor(m_[k],2.9,0,2.5)
A0=load('address')
for p in shapely.get_coordinates(A0.g.values):
    if X0+20<p[0]<X1-20 and Y0+20<p[1]<Y1-20: n2+=putdoor(p,1.5,1,9)
for (i,e),D in DO.items(): k,j=PI[i]; o=bch[k][j]; o.append([]) if len(o)==8 else None; o[8]+=[v for a,b,ty in sorted(D) for v in(e,round(a*10),round(b*10),ty)]
log('carriage doors',n1,'front doors',n2)
# ------------------------------------------------ road graph
def flags(r): return {v for q in (r['road_flags'] if r['road_flags'] is not None else []) for v in q['values']}
def oneway(r):
    for q in (r['access_restrictions'] if r['access_restrictions'] is not None else []):
        w_=q.get('when') or {}
        if q['access_type']=='denied' and w_.get('heading') in('backward','forward') and w_.get('mode') is None and w_.get('vehicle') is None and w_.get('during') is None: return 1 if w_['heading']=='backward' else -1
    return 0
DR={'primary':0,'secondary':1,'tertiary':2,'residential':3,'unclassified':3,'living_street':4}; use={}; segs=[]
rb=[];rw=[];br=[]
for r in RD.to_dict('records'):
    f=flags(r); k_=r['class']
    tun=[g for g in pieces(r,'is_tunnel')]; inU='is_tunnel' in f
    if inU:
        if not (k_ in DR and k_ not in('residential','living_street','unclassified') and sum(g.length for g in tun)>.9*r['g'].length and UP.buffer(.5).covers(r['g'])): 
            rest=r['g'].difference(unary_union([g.buffer(.3) for g in tun])) if tun else None
            if k_ in wid and rest is not None and not rest.is_empty: rb.append(rest.buffer(wid[k_],quad_segs=3))
            continue
    bg=[g for g in pieces(r,'is_bridge')]; g_=r['g'].difference(unary_union([g.buffer(.2,cap_style='flat') for g in bg])) if bg else r['g']
    if k_ in wid and not inU and not g_.is_empty:
        rb.append(g_.buffer(wid[k_],quad_segs=3))
        if k_ not in('service','trunk','motorway'): rw.append(g_.buffer(wid[k_]+5,quad_segs=3))
    if k_ in DR:
        co=[tuple(v) for v in np.round(shapely.get_coordinates(r['g']),1)]; co=[v for i,v in enumerate(co) if i==0 or v!=co[i-1]]
        if len(co)>1:
            segs.append((co,oneway(r),DR[k_],r['name'] if isinstance(r['name'],str) else '',2 if inU else 1 if bg else 0))
            for i,v in enumerate(co): use[v]=use.get(v,0)+(2 if i in(0,len(co)-1) else 1)
nid={}; nodes=[]; edges=[]; names=sorted({s[3] for s in segs}|set(K['street'])); ni={v:i for i,v in enumerate(names)}; inb=lambda v: X0+15<v[0]<X1-15 and Y0+15<v[1]<Y1-15
def node(v):
    if v not in nid: nid[v]=len(nodes); nodes.append(v)
    return nid[v]
for co,ow,cl,nm,lv in segs:
    cur=[co[0]]
    for v in co[1:]:
        cur.append(v)
        if use[v]>1:
            if inb(cur[0]) and inb(cur[-1]) and LineString(cur).length>.5: edges.append([node(cur[0]),node(cur[-1]),ow,cl,ni[nm],[int(round(x*10)) for p in cur for x in p],lv])
            cur=[v]
# ------------------------------------------------ surfaces: real pavements where surveyed
CK=f"{SRC}/stage-{hashlib.md5((hs_+str(sum(x.area for x in rb))).encode()).hexdigest()[:8]}.pkl"; CD=pickle.load(open(CK,'rb')) if os.path.exists(CK) else None
if CD: bu,isl,tro,river2=CD[:4]
else: bu=unary_union([g for g,m_ in zip(G,mh) if m_<4]).buffer(0); isl=unary_union(poly(od('tp').g)+poly(od('il').g)); tro=unary_union(poly(od('tr').g)); river2=river.difference(TR.buffer(3)); log('unions')
green=unary_union(poly([g for b_,g in zip(LU['class'],LU.g) if b_ in('grass','park','garden','meadow','flowerbed')])+poly([g for a_,g in zip(LD.subtype,LD.g) if a_ in('forest','grass')])).buffer(0)
if CD: walk,U=CD[4:]
else: walk=unary_union([tro,isl]); U=unary_union(rb).union(unary_union(rw).intersection(tro.buffer(9,quad_segs=2))).intersection(EXT).difference(walk).difference(bu.buffer(1.1,quad_segs=1)).difference(river2).buffer(-.45,quad_segs=2).buffer(.45,quad_segs=2).union(TR).simplify(.06).buffer(0)
pickle.dump((bu,isl,tro,river2,walk,U),open(CK,'wb')); log('roads',round(U.area))
bridge=unary_union([d['road'] for d in DK if d['k']=='o'])
ponds=unary_union([g for a_,g in zip(W['class'],W.g) if a_ not in('river','swimming_pool') and g.geom_type.endswith('Polygon') and g.area>60]).buffer(0).intersection(EXT)

U0=U; U=U.union(bridge)
# ------------------------------------------------ where a car can actually drive on every street: free width between kerbs
OFF=np.arange(-12,12.01,.3); shapely.prepare(U)
def stations(co):
    L=LineString(co); n_=max(2,int(np.ceil(L.length/5))+1); s_=np.linspace(0,L.length,n_); p=shapely.get_coordinates(shapely.line_interpolate_point(L,s_)); a_=shapely.get_coordinates(shapely.line_interpolate_point(L,np.maximum(0,s_-1.5))); b_=shapely.get_coordinates(shapely.line_interpolate_point(L,np.minimum(L.length,s_+1.5))); t=b_-a_; t/=np.hypot(*t.T)[:,None]+1e-9; return p,np.column_stack([-t[:,1],t[:,0]])
ST_=[stations(np.array(e[5]).reshape(-1,2)/10) for e in edges]; cnt=np.array([len(p) for p,_ in ST_]); SP=np.vstack([p for p,_ in ST_]); SN=np.vstack([m_ for _,m_ in ST_]); own_=np.repeat(np.arange(len(edges)),cnt)
gp=SP[:,None,:]+SN[:,None,:]*OFF[None,:,None]; onr=shapely.contains_xy(U,gp[...,0].ravel(),gp[...,1].ravel()).reshape(len(SP),len(OFF))
und=np.array([e[6]==2 for e in edges])[own_]; onr[und]=np.abs(OFF)<5.2
lev_=[e.pop(6) for e in edges]
def run(m_,c0):                                  # free interval of each row containing (or closest to) offset c0
    lo_=np.zeros(len(m_));hi_=np.zeros(len(m_)); mid=len(OFF)//2
    for i in range(len(m_)):
        r=np.where(m_[i])[0]
        if not len(r): continue
        k=r[np.argmin(np.abs(OFF[r]-c0[i]))]; a_=b_=k
        while a_>0 and m_[i,a_-1]: a_-=1
        while b_<len(OFF)-1 and m_[i,b_+1]: b_+=1
        lo_[i],hi_[i]=OFF[a_]-.15,OFF[b_]+.15
    return lo_,hi_
near=onr[:,(np.abs(OFF)<3.1)].any(1); good=np.array([near[own_==i].mean()>.75 for i in range(len(edges))]); log('streets blocked by a building',int((~good).sum()))
KL,KR=run(onr,np.zeros(len(SP))); st0=np.r_[0,np.cumsum(cnt)]
for i,e in enumerate(edges): e.append((st0[i],st0[i+1])); e.append(lev_[i])
edges=[e for e,g_ in zip(edges,good) if g_]
import networkx as nx_
gg=nx_.DiGraph()
for a,b,ow,*_ in edges:
    if ow>=0: gg.add_edge(a,b)
    if ow<=0: gg.add_edge(b,a)
keep=max(nx_.strongly_connected_components(gg),key=len); edges=[e for e in edges if e[0] in keep and e[1] in keep]; log('graph',len(keep),'nodes',len(edges),'edges')
used=sorted({x for e in edges for x in e[:2]}); re_={v:i for i,v in enumerate(used)}; nodes=[nodes[i] for i in used]
for e in edges: e[0],e[1]=re_[e[0]],re_[e[1]]
NP=np.array(nodes); deg=np.zeros(len(nodes),int)
for e in edges: deg[e[0]]+=1; deg[e[1]]+=1
FX=od('fx'); FX=FX[FX.lib_ouvrag=='Feux Tricolores']; fp=np.unique(np.round(shapely.get_coordinates(FX.g.values)/1.2).astype(int),axis=0)*1.2; fp=fp[(fp[:,0]>X0)&(fp[:,0]<X1)&(fp[:,1]>Y0)&(fp[:,1]<Y1)]
d_,_=cKDTree(fp).query(NP); sig=np.where((d_<20)&(deg>=3))[0]; T2=cKDTree(NP[sig]); G2=nx_.Graph(); G2.add_nodes_from(range(len(sig))); G2.add_edges_from(T2.query_pairs(24)); ctl=np.full(len(nodes),-1)
for i,cc in enumerate(nx_.connected_components(G2)):
    for x in cc: ctl[sig[x]]=i
log('signal controllers',int(ctl.max()+1),'poles',len(fp))
U=U0
SF,plz,PIT,cage,big,green2=PL.surfaces(EXT,LU,LD,RD,U,bu,ponds,river2); log('sports and park grounds',{k:round(v.area) for k,v in SF.items()}); spo=unary_union(list(SF.values())); green=green.difference(plz).difference(spo).buffer(0)
import aerial; NG,NS,NT,TA=aerial.fill(EXT,bu,U,river2,walk,green,spo,ponds,log); NG=NG.difference(unary_union([UP,OP])); green=green.union(NG).buffer(0); SF['sand']=SF['sand'].union(NS).buffer(0); SF['tar']=NT; spo=unary_union(list(SF.values()))
OBJ,HOLE=PL.objects(EXT,LU,LD,IN,RD,U,bu,bu,PIT,cage,big,green2,ML,BW,UP,OP,F,river2,log)
# level walls that show: re-measured on the finished ground
m_=(BW[:,:2]+BW[:,2:])/2; t_=BW[:,2:]-BW[:,:2]; l_=np.hypot(*t_.T); n_=np.column_stack([-t_[:,1],t_[:,0]])/l_[:,None]; ex_=[BW[:,:2]+t_*.04,BW[:,2:]-t_*.04]; lv=lambda p,s: F.at(*(p+n_*s*1.7).T); hA=np.array([[lv(p,s) for p in ex_] for s in(1,-1)]); up_=hA.mean(1).argmax(0); dz=np.abs(hA[0]-hA[1]).mean(0); shapely.prepare(bu); shapely.prepare(river2)
nr_=shapely.dwithin(shapely.points(m_),U,14)|shapely.dwithin(shapely.points(m_),river2,45); PG=unary_union([LineString([p[:2]+(p[2:]-p[:2])*.06,p[2:]+(p[:2]-p[2:])*.06]).buffer(2.2,cap_style='flat') for p in PORT]).union(U.buffer(-.9)); shapely.prepare(PG); pp_=[p for p in PORT if np.hypot(*(p[2:]-p[:2]))>.5]; pn_=STRtree([LineString([p[:2],p[2:]]) for p in pp_]).nearest(shapely.points(m_)); pd_=np.array([(p[2:]-p[:2])/np.hypot(*(p[2:]-p[:2])) for p in pp_])[pn_]; al_=np.abs((pd_*t_).sum(1)/l_)>.8; ok_=~(shapely.contains_xy(PG,m_[:,0],m_[:,1])&al_)&((dz>.7)&nr_|(dz>2.2))&(l_>.2)&~shapely.contains_xy(bu.buffer(.9),m_[:,0],m_[:,1])&~shapely.dwithin(shapely.points(m_),river2,1.0)&shapely.contains_xy(EXT.buffer(-3),m_[:,0],m_[:,1]); WL=[]
for i in np.where(ok_)[0]:
    p,q_=(BW[i,:2],BW[i,2:]) if up_[i]==1 else (BW[i,2:],BW[i,:2]); u_=up_[i]; h1=[hA[u_,0,i],hA[u_,1,i]]; h0=[hA[1-u_,0,i],hA[1-u_,1,i]]
    if u_==0: h1,h0=h1[::-1],h0[::-1]
    WL.append([*p,*q_,*h0,*h1])            # the low side is on the left of p -> q
WL=np.array(WL); WG=np.array([LineString([w[:2],w[2:4]]) for w in np.vstack([WL[:,:4],PORT])]); strip=unary_union(shapely.buffer(WG,.32,cap_style='flat')); WTR=STRtree(WG); log('retaining walls drawn',len(WL),round(shapely.length(WG).sum()),'m')
SOB=[]; court=[p for p in PIT if p[0]=='tennis']
for n_s,g,k in SO: c0=np.array(g.centroid.coords[0]); cs_=min(court,key=lambda p:np.hypot(*(p[1]-c0)),default=None); SOB.append([k,*PL.stadium(n_s,g,cs_[1:6] if cs_ is not None and np.hypot(*(cs_[1]-c0))<30 else None)])
CUT=unary_union([UP.buffer(-.5),OP.buffer(-.5)])
def clipf(o):
    if o[0]!='f': return [o]
    g=LineString(np.array(o[5]).reshape(-1,2)/10); 
    if not g.intersects(CUT): return [o]
    return [[*o[:5],[int(round(v*10)) for v in np.array(l.coords).ravel()]] for l in shapely.get_parts(g.difference(CUT)) if l.geom_type=='LineString' and l.length>1]
OBJ=[q for o in OBJ for q in clipf(o)]
ng=0
for g in shapely.get_parts(unary_union(poly(list(LU[LU['class'].isin(['cemetery','grave_yard'])].g))).intersection(EXT).buffer(0)):
    fr=g.buffer(-1.5).difference(U.buffer(1.4)).difference(bu.buffer(1)); shapely.prepare(fr); mr=np.array(g.minimum_rotated_rectangle.exterior.coords); e=mr[1]-mr[0]; e=e/np.hypot(*e); n=np.array([-e[1],e[0]]); c0=np.array(g.centroid.coords[0]); a_=round(float(np.degrees(np.arctan2(*n))))
    for iy in range(-60,61):
        for ix in range(-110,111):
            if ix%14==0: continue
            p_=c0+e*ix*1.5+n*iy*3.
            if shapely.contains_xy(fr,*p_) and rng.random()<.93: OBJ.append(['q',*p_,a_]); ng+=1
log('graves',ng)
land=EXT.difference(river2).difference(strip).difference(HOLE); LAY={'road':U.difference(strip),'grass':land.intersection(green).difference(U).difference(ponds).difference(tro),'pond':ponds.difference(U)}; LAY.update({k:land.intersection(v) for k,v in SF.items()}); LAY['pave']=land.difference(U).difference(ponds).difference(LAY['grass']).difference(spo)
PPs=[g for g in poly(od('pp').g)]; ped=[]
for g in PPs:
    r=g.minimum_rotated_rectangle
    if r.geom_type!='Polygon' or not EXT.contains(r.centroid) or r.area<4: continue
    q=np.array(r.exterior.coords)[:4]; e1,e2=q[1]-q[0],q[3]-q[0]; l1,l2=np.hypot(*e1),np.hypot(*e2)
    ped.append((r.centroid,q.mean(0),e1/l1 if l1>=l2 else e2/l2,max(l1,l2),min(l1,l2)))
RT=STRtree([LineString(np.array(e[5]).reshape(-1,2)/10) for e in edges if e[7]<2]); RL=RT.geometries; cross=[]
for ce,m_,ax,L_,w_ in ped:            # stripes run along the traffic direction: find it from the nearest street
    e=RL[RT.nearest(ce)]; s=e.project(ce); a_,b_=e.interpolate(max(0,s-1.5)),e.interpolate(s+1.5); t=np.array([b_.x-a_.x,b_.y-a_.y]); t/=np.hypot(*t)+1e-9
    if e.distance(ce)>9: continue
    al=abs(t@ax); W_,D_=(L_,w_) if al<.7 else (w_,L_); u=ax if al<.7 else np.array([-ax[1],ax[0]]); cross.append([round(m_[0]*10),round(m_[1]*10),round(np.degrees(np.arctan2(u[1],u[0]))),round(min(W_,30)*10),round(min(D_,6)*10)])
log('crossings',len(cross))
H=F.H[::ST,::ST].astype(float); bl=up(H,ST); rs=np.abs(bl-F.H); st_=unary_union([U.buffer(8),tro.buffer(3),isl.buffer(3),river2.boundary.buffer(60)]); shapely.prepare(st_); big_=rs[:-1,:-1].reshape(NY*26,10,NX*26,10).max((1,3))>.55; jj_,ii_=np.where(big_); cb=shapely.box(X0+ii_*10,Y0+jj_*10,X0+ii_*10+10,Y0+jj_*10+10); kp=st_.intersects(cb)&~river2.contains(cb); FC=np.zeros((NY*26,NX*26),bool); FC[jj_[kp],ii_[kp]]=True; log('fine cells',int(FC.sum()))
PJ,PIi=np.where(FC); PV=np.zeros((len(PJ),11,11)); FI=np.full(FC.shape,-1); FI[PJ,PIi]=np.arange(len(PJ)); has=lambda j,i:(j>=0)&(i>=0)&(j<FC.shape[0])&(i<FC.shape[1])&FC[np.clip(j,0,FC.shape[0]-1),np.clip(i,0,FC.shape[1]-1)]
for n_c,(j,i) in enumerate(zip(PJ,PIi)):
    f_=F.H[j*10:j*10+11,i*10:i*10+11].copy(); b_=bl[j*10:j*10+11,i*10:i*10+11]
    if not has(j-1,i): f_[0]=b_[0]
    if not has(j+1,i): f_[-1]=b_[-1]
    if not has(j,i-1): f_[:,0]=b_[:,0]
    if not has(j,i+1): f_[:,-1]=b_[:,-1]
    PV[n_c]=f_
def ghost(xy):
    """height of ground vertices, taken a step away from a retaining wall on their own side of it"""
    xy=xy.copy(); pt=shapely.points(xy); a_,b_=WTR.query(pt,'dwithin',1.7)
    if len(a_):
        o_=np.lexsort((shapely.distance(pt[a_],WG[b_]),a_)); f_=np.unique(a_[o_],return_index=True); a2,b2=f_[0],b_[o_][f_[1]]; c_=shapely.get_coordinates(shapely.line_interpolate_point(WG[b2],shapely.line_locate_point(WG[b2],pt[a2]))); v_=xy[a2]-c_; d_=np.hypot(*v_.T); xy[a2]+=v_/np.maximum(d_,.05)[:,None]*np.maximum(0,1.7-d_)[:,None]
    x_,y_=np.clip(xy[:,0]-X0,0,F.nx-1.01),np.clip(xy[:,1]-Y0,0,F.ny-1.01); n_=FI[np.clip((y_/10).astype(int),0,FI.shape[0]-1),np.clip((x_/10).astype(int),0,FI.shape[1]-1)]; h_=map_coordinates(H,[y_/ST,x_/ST],order=1); k=n_>=0; h_[k]=F.at(xy[k,0],xy[k,1]); return h_
def pre(g): return list(polys(g))
LP={k:pre(v) for k,v in LAY.items()}; LT={k:STRtree(v) for k,v in LP.items()}; Q=lambda v:round(v/SC)
def orient(g): return [shapely.geometry.polygon.orient(q) for q in polys(g)]
def chunk(k):
    cx,cy=X0+(k%NX)*CH,Y0+(k//NX)*CH; Bx=box(cx,cy,cx+CH,cy+CH); out={}
    for name in LAY:
        gs=[LP[name][i] for i in LT[name].query(Bx,'intersects')]
        if not gs: continue
        g=shapely.set_precision(unary_union([shapely.intersection(x,Bx) for x in gs]),SC); ps=list(polys(g))
        if not ps: continue
        if name=='road':
            ed=[]
            for q_ in orient(g):
                for r in [q_.exterior,*q_.interiors]:
                    co=np.array(r.coords); a_,b_=co[:-1],co[1:]; on=((np.abs(a_[:,0]-b_[:,0])<.02)&((np.abs(a_[:,0]-cx)<.05)|(np.abs(a_[:,0]-cx-CH)<.05)))|((np.abs(a_[:,1]-b_[:,1])<.02)&((np.abs(a_[:,1]-cy)<.05)|(np.abs(a_[:,1]-cy-CH)<.05)))
                    run=[]
                    for i in range(len(a_)):
                        if on[i]:
                            if len(run)>1: ed.append(run)
                            run=[]
                        else:
                            if not run: run=[a_[i]]
                            run.append(b_[i])
                    if len(run)>1: ed.append(run)
            out['kerb']=[[int(round((v-o)*20)) for p in r for v,o in zip(p,(cx,cy))] for r in ed]
        vs={};P=[];I=[]
        def vid(p):
            key=(round((p[0]-cx)/SC),round((p[1]-cy)/SC))
            if key not in vs: vs[key]=len(P); P.append(key)
            return vs[key]
        cs=10 if name=='road' else 20; T=STRtree(ps); [shapely.prepare(p) for p in ps]; cj,ci=(k//NX)*26,(k%NX)*26; fc=FC[cj:cj+26,ci:ci+26]; bx=[]; sub=2.5 if name in('road','pave','grass','sand') else 5
        for y_ in range(0,CH,cs):
            for x_ in range(0,CH,cs):
                q_=fc[y_//10:(y_+cs)//10,x_//10:(x_+cs)//10]
                if not q_.any(): bx.append((x_,y_,cs)); continue
                for yy in range(y_,y_+cs,10):
                    for xx in range(x_,x_+cs,10): bx+=[(xx+i_*sub,yy+j_*sub,sub) for i_ in range(int(10/sub)) for j_ in range(int(10/sub))] if fc[yy//10,xx//10] else [(xx,yy,10)]
        bx=np.array(bx,float); bx=shapely.box(cx+bx[:,0],cy+bx[:,1],cx+bx[:,0]+bx[:,2],cy+bx[:,1]+bx[:,2])
        for i,j in zip(*T.query(bx,'intersects')):
            if ps[j].contains(bx[i]): q_=[vid(p) for p in shapely.geometry.polygon.orient(bx[i]).exterior.coords[:4]]; I+=[q_[0],q_[1],q_[2],q_[0],q_[2],q_[3]]; continue
            for p in polys(bx[i].intersection(ps[j])):
                for t in shapely.get_parts(shapely.constrained_delaunay_triangles(p)):
                    k_=[vid(v) for v in t.exterior.coords[:3]]
                    if len(set(k_))<3: continue
                    A,B_,C=[P[v] for v in k_]; ar_=(B_[0]-A[0])*(C[1]-A[1])-(B_[1]-A[1])*(C[0]-A[0])
                    if ar_: I+=k_ if ar_>0 else [k_[0],k_[2],k_[1]]
        if len(P)<65535:
            out[name]=[b64(np.array(P,'<i2')),b64(np.array(I,'<u2'))]
            if fc.any(): out[name].append(b64(np.round(ghost(np.array(P)*SC+[cx,cy])*100).astype('<u2')))
        else: print('chunk overflow',k,name)
    return k,out
if __name__=='__main__':
    with Pool(4) as p: res=dict(p.map(chunk,sorted(ONLY) if ONLY else range(NX*NY),chunksize=6))
    log('tessellated',sum(len(base64.b64decode(v[1]))//6 for o in res.values() for k_,v in o.items() if k_!='kerb'),'triangles')
    # simple global pieces
    def tess(g,cell):
        P=[];I=[];vs={}; x0,y0,x1,y1=g.bounds
        for x in np.arange(np.floor(x0/cell)*cell,x1,cell):
            for y in np.arange(np.floor(y0/cell)*cell,y1,cell):
                for p in polys(shapely.intersection(g,box(x,y,x+cell,y+cell))):
                    for t in shapely.get_parts(shapely.constrained_delaunay_triangles(p)):
                        k_=[]
                        for v in shapely.geometry.polygon.orient(t).exterior.coords[:3]:
                            key=(Q(v[0]),Q(v[1])); 
                            if key not in vs: vs[key]=len(P); P.append(key)
                            k_.append(vs[key])
                        I+=k_
        return dict(p=b64(np.array(P,'<i4')),i=b64(np.array(I,'<u4')))
    lines=lambda g:[[int(round(v*10)) for p in q_.coords for v in p] for q_ in shapely.get_parts(shapely.line_merge(g) if g.geom_type!='LineString' else g) if q_.geom_type=='LineString' and q_.length>.4]
    quay=lines(shapely.segmentize(shapely.intersection(MultiPolygon(orient(river2)).boundary,EXT.buffer(-1)),12)); rin=river2.buffer(-1.4); quayh=[[int(round(v*100)) for v in F.at(*(lambda c_,t_:(c_+np.column_stack([t_[:,1],-t_[:,0]])*1.6))(np.array(L).reshape(-1,2)/10,(lambda c_:(np.gradient(c_,axis=0)/(np.hypot(*np.gradient(c_,axis=0).T)[:,None]+1e-9)))(np.array(L).reshape(-1,2)/10)).T)] for L in quay]
    def tessh(g,hat):
        t=tess(g,10); p_=np.frombuffer(base64.b64decode(t['p']),'<i4').reshape(-1,2)*SC; t['h']=b64(np.round(hat(p_)*100).astype('<u2')); return t
    LV=[]
    for d in DK:
        w_=d['wall']; m_=(w_[:,:2]+w_[:,2:4])/2; k_=shapely.contains_xy(river2,m_[:,0],m_[:,1]) if len(w_) else []; w_[k_,6:8]=26.5
    for d in DK: LV.append(dict(k=d['k'],x=d['x'],y=d['y'],nx=d['nx'],ny=d['ny'],h=b64(d['h']),a=tessh(d['road'],d['hat']),**({'b':tessh(d['poly'].difference(d['road']).buffer(0),d['hat'])} if d['poly'].difference(d['road']).area>2 else {}),w=[int(round(v*(10 if n_%8<4 else 100))) for n_,v in enumerate(d['wall'].ravel())],e=[[round(float(v[0]),2),round(float(v[1]),2),round(float(np.arctan2(dd_[1],dd_[0])),4),round(ht,1),round(float(d['hat']([v])[0]),2),round(float(F.at(*(v-dd_*2.5))),2)] for v,dd_,ht in d['ends']]))
    # trees: city register (position, height), minus those the circuit needs gone
    A=od('ar'); q=shapely.get_coordinates(A.g.values); hh=np.nan_to_num(A.hauteurenm.values.astype(float)); noT=U.buffer(-.35); [shapely.prepare(g) for g in (noT,bu,green,river2)]; TRb=TR.buffer(1.4); shapely.prepare(TRb)
    k_=(q[:,0]>X0+5)&(q[:,0]<X1-5)&(q[:,1]>Y0+5)&(q[:,1]<Y1-5)&(hh<40)&~shapely.contains_xy(noT,q[:,0],q[:,1])&~shapely.contains_xy(bu,q[:,0],q[:,1])&~shapely.contains_xy(TRb,q[:,0],q[:,1])&~shapely.contains_xy(river2,q[:,0],q[:,1]); q,hh=q[k_],hh[k_]; hh=np.where(hh<3,rng.uniform(4,7,len(hh)),hh)
    n_reg=len(q); fo=unary_union(poly([g for a_,g in zip(LD.subtype,LD.g) if a_=='forest'])).intersection(EXT.buffer(-5)).difference(U.buffer(2)).buffer(0); shapely.prepare(fo); f=rng.uniform((X0,Y0),(X1,Y1),(int((X1-X0)*(Y1-Y0)/110),2)); f=f[shapely.contains_xy(fo,f[:,0],f[:,1])]; dd,_=cKDTree(q).query(f) if len(f) else (np.zeros(0),0); f=f[dd>6]; q=np.vstack([q,f]); hh=np.r_[hh,rng.uniform(9,16,len(f))]; dd,_=cKDTree(q).query(TA); TA=TA[(dd>4.5)&(TL.tree(TA)>2.8)]; q=np.vstack([q,TA]); hh=np.r_[hh,rng.uniform(7,14,len(TA))]; tz=TL.tree(q); k_=(tz>2.2)|(np.arange(len(q))<n_reg); q,tz=q[k_],tz[k_]; hh=np.where(tz>2.2,np.clip(tz,3,32),4.); log('trees',len(q),'of which forest fill',len(f),'gardens',len(TA))
    # lamps
    E=od('ep'); E=E[E.lib_ouvrag.isin(['Candélabre'])&~E.voie_categorie.isin(['SOUTERRAINS','BOULEVARD PERIPHERIQUE'])]; lp=np.unique(np.round(shapely.get_coordinates(E.g.values)/1.5).astype(int),axis=0)*1.5; k_=(lp[:,0]>X0+5)&(lp[:,0]<X1-5)&(lp[:,1]>Y0+5)&(lp[:,1]<Y1-5)&~shapely.contains_xy(TRb,lp[:,0],lp[:,1])&~shapely.contains_xy(noT,lp[:,0],lp[:,1])&~shapely.contains_xy(river2,lp[:,0],lp[:,1]); lp=lp[k_]; log('lamps',len(lp))
    # parking: each surveyed bay becomes n cars along the kerb
    s_=od('st'); s_=s_[~s_.regpri.isin(['2 ROUES'])]; pk=[]; bu1=bu.buffer(.6); shapely.prepare(bu1)
    for g,ty,ln,npl in zip(s_.g,s_.typsta,s_.lon.astype(float),s_.plarel.astype(float)):
        if not EXT.buffer(-20).contains(g): continue
        e=RL[RT.nearest(g)]
        if e.distance(g)>16: continue
        s=e.project(g); a_,b_=e.interpolate(max(0,s-2)),e.interpolate(s+2); t=np.array([b_.x-a_.x,b_.y-a_.y]); t/=np.hypot(*t)+1e-9; pit=5.3 if ty=='Longitudinal' else 2.5 if ty=='Bataille' else 3.1; ln=ln if ln==ln and 2<ln<200 else pit
        m_=int(max(1,round(npl))) if npl==npl and npl>0 else max(1,int(ln//pit)); m_=min(m_,max(1,int(ln/pit+.35))); an=np.arctan2(t[1],t[0])+(0 if ty=='Longitudinal' else np.pi/2 if ty=='Bataille' else np.pi/3.4)
        for i in range(m_):
            p=np.array([g.x,g.y])+t*(i-(m_-1)/2)*pit
            if bu1.contains(Point(p)): continue
            pk.append([round(p[0]*10),round(p[1]*10),round(np.degrees(an+(np.pi if ty=='Longitudinal' and (-t[1]*(p[0]-e.interpolate(s).x)+t[0]*(p[1]-e.interpolate(s).y))>0 else 0)))%360])
    PK=np.array(pk); tr_=cKDTree(PK[:,:2]); bad=set()
    for i,j in sorted(tr_.query_pairs(21)): 
        if i not in bad: bad.add(j)
    PK=np.delete(PK,list(bad),0); log('parking places',len(PK))
    # free width once parked cars are in place, then drop the few parked cars that would still block a lane
    kd2=cKDTree(PK[:,:2]/10); A_=np.radians(PK[:,2]); fr=onr.copy(); gpf=gp.reshape(-1,2); act=np.where(onr.ravel())[0]
    dd,ii=kd2.query(gpf[act],k=5,distance_upper_bound=3.2)
    for k in range(5):
        ok=ii[:,k]<len(PK); q_=ii[ok,k]; v=gpf[act[ok]]-PK[q_,:2]/10; f_=np.abs(v[:,0]*np.cos(A_[q_])+v[:,1]*np.sin(A_[q_])); l_=np.abs(-v[:,0]*np.sin(A_[q_])+v[:,1]*np.cos(A_[q_])); fr.ravel()[act[ok][(f_<2.5)&(l_<1.05)]]=False
    fr[und]=onr[und]
    # widest free interval overlapping the carriageway near the centreline
    FL,FR=KL.copy(),KR.copy()
    for i in range(len(SP)):
        m_=fr[i]&(OFF>=KL[i])&(OFF<=KR[i]); d_=np.diff(np.r_[0,m_.astype(int),0]); a_=np.where(d_==1)[0]; b_=np.where(d_==-1)[0]
        if len(a_):
            sc_=(b_-a_)*.3-.35*np.abs((OFF[a_]+OFF[b_-1])/2); k=int(np.argmax(sc_)); w_=(b_[k]-a_[k])*.3
            if w_>=2.4: FL[i],FR[i]=OFF[a_[k]]-.15,OFF[b_[k]-1]+.15
    out_e=[]; lanep=[]
    for e in edges:
        a_,b_=e[6]; fl,fr_=FL[a_:b_].copy(),FR[a_:b_].copy(); n_=b_-a_
        if n_>4: fl[0],fl[-1],fr_[0],fr_[-1]=fl[1],fl[-2],fr_[1],fr_[-2]
        if n_>=5:   # junction mouths widen: keep the mid-block width, smooth
            w_=np.median(fl),np.median(fr_); fl=np.clip(fl,w_[0]-1.2,None); fr_=np.clip(fr_,None,w_[1]+1.2); ker=np.ones(5)/5; fl=np.convolve(np.pad(fl,2,'edge'),ker,'valid'); fr_=np.convolve(np.pad(fr_,2,'edge'),ker,'valid')
        bad=fr_-fl<2.3; mid_=(fl+fr_)/2; fl[bad]=mid_[bad]-1.15; fr_[bad]=mid_[bad]+1.15; W_=np.percentile(fr_-fl,30); two=e[2]==0; nl=max(1,int(W_/(2 if two else 1)//2.85)); nl=min(nl,3)
        w2=(fr_-fl); ls=[]
        for d_ in ([1,-1] if two else [1]):
            for k in range(nl): ls.append(fl+w2*((k+.5)/(nl*2) if two and d_==1 else (nl*2-k-.5)/(nl*2) if two else (k+.5)/nl))
        for o_ in (ls if e[7]<2 else []): lanep.append(SP[a_:b_]+SN[a_:b_]*o_[:,None])
        r1=lambda v:[int(round(x*10)) for x in v]
        out_e.append([e[0],e[1],e[2],e[3],e[4],r1(SP[a_:b_].ravel()),r1(np.column_stack([fl,fr_]).ravel()),nl,r1(np.column_stack([KL[a_:b_],KR[a_:b_]]).ravel()),e[7]])
    LPt=np.vstack([np.vstack([p_]+[p_[:-1]+(p_[1:]-p_[:-1])*f_ for f_ in(.25,.5,.75)]) for p_ in lanep]); hit=np.zeros(len(PK),bool); rr=cKDTree(LPt).query_ball_point(PK[:,:2]/10,3.6)
    for i,l in enumerate(rr):
        if l: v=LPt[l]-PK[i,:2]/10; hit[i]=bool(((np.abs(v[:,0]*np.cos(A_[i])+v[:,1]*np.sin(A_[i]))<2.9)&(np.abs(-v[:,0]*np.sin(A_[i])+v[:,1]*np.cos(A_[i]))<1.85)).any())
    log('parked cars removed from lanes',int(hit.sum())); PK=PK[~hit]; edges=out_e; TR2=TR.buffer(1.1); shapely.prepare(TR2); PK[shapely.contains_xy(TR2,PK[:,0]/10,PK[:,1]/10),2]+=1000
    # signal poles: each belongs to the controller nearest to it and shows the approach it faces
    kd=cKDTree(NP[sig]); dd,ii=kd.query(fp); poles=[[round(p[0]*10),round(p[1]*10),int(ctl[sig[i]]),int(sig[i])] for p,d,i in zip(fp,dd,ii) if d<26 and not TR.contains(Point(p))]
    # addresses by street
    AD=load('address'); AD=AD[AD.number.notna()&AD.street.notna()]; q2=shapely.get_coordinates(AD.g.values); k_=(q2[:,0]>X0+20)&(q2[:,0]<X1-20)&(q2[:,1]>Y0+20)&(q2[:,1]<Y1-20); ad={}
    for st,nu,pc,p in zip(AD.street[k_],AD.number[k_],AD.postcode[k_],q2[k_]): ad.setdefault((st,str(pc)[-2:] if str(pc).startswith('75') else 'Boulogne' if str(pc)=='92100' else str(pc)),{}).setdefault(str(nu),[int(round(p[0])),int(round(p[1]))])
    addr=[[s,a_,','.join(f'{k}:{v[0]}:{v[1]}' for k,v in d.items())] for (s,a_),d in sorted(ad.items())]; log('streets with addresses',len(addr),'numbers',sum(len(d) for d in ad.values()))
    ex=pd.DataFrame(dict(x=0,y=0),index=[0])
    cand=[r['g'] for r in S[S.subtype=='rail'].to_dict('records') if r['name']=='Métro 6'] or [RD.g.iloc[0]]; X=Point(10,-245); vl=min(cand,key=lambda g:g.distance(X)); vc=shapely.get_coordinates(vl); i0=int(np.argmin(np.hypot(vc[:,0]-X.x,vc[:,1]-X.y))); a=b=i0; run=0
    while a>0 and run<140: run+=np.hypot(*(vc[a]-vc[a-1])); a-=1
    run=0
    while b<len(vc)-1 and run<1000: run+=np.hypot(*(vc[b]-vc[b+1])); b+=1
    sub=LineString(vc[a:b+1]); sub=sub.reverse() if sub.coords[0][0]>sub.coords[-1][0] else sub
    J=lambda f,o: (open(f'{DATA}/{f}.json','w').write(o if isinstance(o,str) else json.dumps(o,separators=(',',':'),ensure_ascii=False)),log(f,round(__import__('os').path.getsize(f'{DATA}/{f}.json')/1e6,2),'MB'))
    J('terrain',dict(step=ST,x0=X0,y0=Y0,nx=len(gx),ny=len(gy),h=b64(np.round(H*100).astype('<u2')),water=26.5,sc=SC,ch=CH,cnx=NX,cny=NY,quay=quay,quayh=quayh,river=tess(river2,260),viaduct=[[int(v*10) for v in p] for p in shapely.get_coordinates(sub.simplify(.2))],trees=[v for (x,y),h_ in zip(q,hh) for v in (round(x*10),round(y*10),round(h_*10))]))
    J('levels',dict(cells=b64((PJ*NX*26+PIi).astype('<u4')),v=b64(np.round(PV*100).astype('<u2')),decks=LV,walls=[int(round(v*(10 if n_%8<4 else 100))) for n_,v in enumerate(WL.ravel())]))
    J('places',dict(o=[[o[0],round(o[1]*10),round(o[2]*10),*o[3:]] for o in OBJ],stades=SOB))
    rows=[json.dumps([k,o],separators=(',',':')) for k,o in sorted(res.items())]; J('ground','[\n'+',\n'.join(rows)+'\n]')
    J('buildings','[\n'+',\n'.join(json.dumps([k,v],separators=(',',':')) for k,v in sorted(bch.items()))+'\n]')
    J('streets',dict(names=names,nodes=[int(round(v*10)) for p in nodes for v in p],ctl=ctl.tolist(),edges=edges,poles=poles,cross=cross,lamps=[int(round(v*10)) for p in lp for v in p],parking=PK.ravel().tolist()))
    J('addresses','[\n'+',\n'.join(json.dumps(a_,ensure_ascii=False,separators=(',',':')) for a_ in addr)+'\n]')
    J('track',dict(step=2,names=names,pts=[[round(a,2),round(b,2),round(h_,2),round(o_,2),ni[s_]] for (a,b),h_,o_,s_ in zip(c,hw,off,K['street'])]))
