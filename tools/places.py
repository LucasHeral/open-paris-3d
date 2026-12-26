"""Sports grounds, parks, fences and gates, metro entrances, stadium bowls: where they really are."""
import numpy as np, pandas as pd, shapely, collections
from shapely import Polygon, LineString, Point, STRtree, box
from shapely.ops import unary_union, linemerge
from scipy.spatial import cKDTree
from common import *
r1=lambda v:[int(round(float(x)*10)) for x in np.ravel(v)]
def tags(r):
    t=r.get('source_tags'); return dict(t) if t is not None else {}
def polys(g):
    for q in shapely.get_parts(g):
        if q.geom_type=='Polygon' and q.area>.5: yield q
        elif q.geom_type in('MultiPolygon','GeometryCollection'): yield from polys(q)
def rect(g):
    """centre, long axis angle, length, width, how rectangular"""
    q=np.array(g.minimum_rotated_rectangle.exterior.coords)[:4]; a,b=q[1]-q[0],q[2]-q[1]; la,lb=np.hypot(*a),np.hypot(*b); a,la,lb=(a,la,lb) if la>=lb else (b,lb,la); c=q.mean(0); return c,np.arctan2(a[1],a[0]),la,lb,g.area/max(1,la*lb)
class Tiles:
    """a huge outline cut into small tiles, so that a fence only meets its own neighbourhood"""
    def __init__(s,g,step=60):
        s.p=[]
        def cut(g,x0,y0,x1,y1):
            g=shapely.clip_by_rect(g,x0,y0,x1,y1)
            if g.is_empty: return
            if x1-x0<=step: s.p.append(g if g.is_valid else shapely.make_valid(g)); return
            x,y=(x0+x1)/2,(y0+y1)/2
            for a in((x0,y0,x,y),(x,y0,x1,y),(x0,y,x,y1),(x,y,x1,y1)): cut(g,*a)
        a,b,c,d=g.bounds; m=max(c-a,d-b); cut(g,a,b,a+m,b+m); s.t=STRtree(s.p)
    def near(s,g): i=s.t.query(g,'intersects'); return unary_union([s.p[k] for k in i]) if len(i) else None
    def off(s,g): n=s.near(g); return g if n is None else g.difference(n)
    def on(s,g): n=s.near(g); return LineString() if n is None else g.intersection(n)
def lines(g): return [l for l in shapely.get_parts(linemerge(g) if g.geom_type=='MultiLineString' else g) if l.geom_type=='LineString' and l.length>.6]
STADE={'Parc des Princes':(-2338,-1842),'Jean-Bouin':(-2347,-1633),'Philippe-Chatrier':(-2619,-1202),'Suzanne-Lenglen':(-2824,-1186),'Simonne-Mathieu':(-2304,-1336),'Court 14':(-2990,-1156)}
GUIMARD={"Victor Hugo","Porte Dauphine","Porte d'Auteuil","Michel-Ange - Auteuil","Michel-Ange - Molitor","Chardon-Lagache","Mirabeau","Église d'Auteuil","Kléber","Boissière","Argentine"}
def surfaces(EXT,LU,LD,RD,U,bu,ponds,river2):
    """Ground kinds that replace plain grass or pavement, plus the markings to draw on them."""
    cut=unary_union([U,bu,ponds,river2]); L=collections.defaultdict(list); P=[]; cage=[]; big=[]
    rg=unary_union([g for n,g in zip(LU.name,LU.g) if n=='Stade Roland-Garros'])
    for r in LU.to_dict('records'):
        g=r['g']; c=r['class']
        if not EXT.buffer(-15).contains(g) or c not in('pitch','track','playground','flowerbed'): continue
        t=tags(r); sp=(t.get('sport') or '').split(';')[0].strip(); su=t.get('surface') or r['surface']; su=su if isinstance(su,str) else ''
        if g.geom_type=='LineString':
            if c=='track' and sp in('athletics','running') and g.length>40: L['track'].append(g.buffer(2.4))
            continue
        if not g.geom_type.endswith('Polygon'): continue
        if c=='playground': L['soft'].append(g); P.append(['play',*rect(g)[:4],g]); continue
        if c=='flowerbed': L['bed'].append(g); continue
        if c=='track':
            if sp in('athletics','running'): L['track'].append(g)
            elif sp=='equestrian': L['sand'].append(g)
            elif sp in('cycling','roller'): L['hard'].append(g)
            continue
        ce,an,l,w,q=rect(g); A=g.area; clay='clay' in su or 'sand' in su or rg.buffer(5).contains(g)
        if sp in('soccer','rugby','rugby_union','rugby_league','field_hockey','hockey','american_football','cricket','football') and (A>1500 or 'grass' in su or 'turf' in su) or (sp in('','multi') and A>2500): k='turf'
        elif sp in('tennis','paddle_tennis','padel'): k='clay' if clay else 'hard'
        elif sp in('boules','petanque','equestrian','beachvolleyball','long_jump','archery'): k='sand'
        elif sp in('table_tennis','chess','climbing'): continue
        elif sp=='pelota': k='hard'
        else: k='hard'
        L[k].append(g)
        kind={'soccer':'foot','rugby':'rugby','rugby_union':'rugby','field_hockey':'hockey','hockey':'hockey','tennis':'tennis','padel':'tennis','basketball':'basket','handball':'hand','multi':'multi' if A<2500 else 'foot','boules':'boules','petanque':'boules'}.get(sp,'multi' if k=='hard' else '')
        if k=='turf' and not kind: kind='foot'
        if kind and q>.72: P.append([kind,ce,an,l,w,g])
        if kind in('tennis','basket','multi','hand') or kind=='foot' and A<1800: cage.append(g)
        if k=='turf' and A>3000: big.append((ce,an,l,w,g))
    # parks: real lawns where they are mapped, stabilised sand around them, sand paths through the grass elsewhere
    G=lambda cl: [g for a,g in zip(LU['class'],LU.g) if a in cl and g.geom_type.endswith('Polygon')]; lawn=unary_union([shapely.make_valid(g) for g in G(('grass','flowerbed','meadow'))]+[shapely.make_valid(g) for a,g in zip(LD.subtype,LD.g) if a in('forest','shrub','grass') and g.geom_type.endswith('Polygon')]).buffer(0)
    for g in G(('park',)):
        g=shapely.make_valid(g); 
        if g.area<30000 and g.intersection(lawn).area>.22*g.area: L['sand'].append(g.difference(lawn))
    green=unary_union([lawn]+[shapely.make_valid(g) for g in G(('park','garden'))]).buffer(0); shapely.prepare(green); pv=[]
    for r in RD.to_dict('records'):
        if r['class'] in('footway','path','pedestrian','track','cycleway','bridleway','steps') and r['g'].intersects(green):
            b=r['g'].buffer({'pedestrian':2.2,'track':1.7,'bridleway':1.6,'cycleway':1.4}.get(r['class'],1.35),quad_segs=3); s=r['road_surface']; paved=s is not None and len(s) and any('paved'==x['value'] or x['value'] in('paving_stones','metal') for x in s); (pv if paved or r['class']=='cycleway' else L['sand']).append(b)
    pl=unary_union([shapely.make_valid(g) for a,g in zip(LU['class'],LU.g) if a in('pedestrian','plaza') and g.geom_type.endswith('Polygon')]+pv).buffer(0); out={}; done=cut
    for k in('clay','hard','track','turf','soft','bed','sand'):
        u=unary_union([shapely.make_valid(g) for g in L[k]]).buffer(0).intersection(EXT).difference(done).difference(pl if k=='sand' else Point(0,0)).buffer(-.12).buffer(.12).simplify(.06).buffer(0); out[k]=u; done=done.union(u)
    return out,pl,P,cage,big,green
def objects(EXT,LU,LD,IN,RD,U,bu,bh,P,cage,big,green,ML,BW,UP,OP,F,river2,log):
    O=[]; Uin=U.buffer(-.3,quad_segs=2); wallsnear=[]; add=lambda k,x,y,*v:O.append([k,float(x),float(y),*v]); inE=EXT.buffer(-12); shapely.prepare(inE)
    for kind,c,a,l,w,g in P:
        if inE.contains(Point(c)): add('p',*c,kind,round(float(a),4),r1([l,w]))
    # --- fences, hedges and walls, opened where a gate was surveyed
    no=unary_union([U.buffer(.15),bu.buffer(.35),river2,OP]); ga=IN[IN['class'].isin(['gate','lift_gate','swing_gate','entrance'])]; gp=shapely.get_coordinates(shapely.centroid(ga.g.values)); sv=unary_union([g for c,g in zip(RD['class'],RD.g) if c in('service','track','residential')]); shapely.prepare(sv); drv=shapely.dwithin(shapely.points(gp),sv,1.6)
    raw=[]; NO=Tiles(no); log('tiles')
    for r in IN[IN['class'].isin(['fence','wall','hedge','guard_rail'])].to_dict('records'):
        g=r['g']; t=tags(r); g=g.boundary if g.geom_type.endswith('Polygon') else g
        if not g.intersects(inE) or g.length<1: continue
        ft=t.get('fence_type',''); k={'wall':2,'hedge':3,'guard_rail':4}.get(r['class'],1 if ft in('chain_link','wire','net','metal_mesh') else 0); h=r['height'] if r['height']==r['height'] and r['height'] else {0:1.7,1:3.,2:2.1,3:1.3,4:.8}[k]; raw.append((k,min(float(h),6),g.intersection(inE)))
    seen=STRtree([x[2] for x in raw])
    un=[g.buffer(2.6,join_style='mitre') for g in cage]; un=unary_union(un) if un else Polygon()
    for q in polys(un):
        e=q.exterior; near=sum(l.length for i in seen.query(q.buffer(4)) for l in lines(raw[i][2].intersection(q.buffer(4))))
        if near<.45*e.length and inE.contains(q): raw.append((1,3.2,LineString(e.coords)))
    # property lines along the streets (survey of walls), where nothing else was mapped
    m=linemerge([g for g in ML if g.geom_type=='LineString']); m=list(shapely.get_parts(m)); nr=U.buffer(17,quad_segs=2); NR=Tiles(nr); shapely.prepare(nr); bz=bu.buffer(.9); shapely.prepare(bz); got=unary_union([x[2] for x in raw]).buffer(2.2); ret=unary_union([LineString([s[:2],s[2:]]) for s in BW]).buffer(.6); CT=[Tiles(v) for v in(bz,got,ret,no,UP) if not v.is_empty]; cn=0; log('street walls')
    for g in m:
        if g.length<2.5 or not nr.intersects(g) or bz.contains(g): continue
        d=g
        for v in CT: d=v.off(d)
        d=NR.on(d)
        for l in lines(d):
            if l.length>3.2: raw.append((5,2.2,l)); cn+=l.length
    log('property fences along streets',round(cn),'m')
    AL=[];AK=[]
    for k,h,g in raw:
        for l in lines(NO.off(g)): AL.append(l.simplify(.12)); AK.append((k,h))
    T=STRtree(AL); hit=collections.defaultdict(list); ng=0
    extra=[]                                     # a drive that crosses a fence always has a gate
    for r in RD[RD['class'].isin(['service','residential'])].to_dict('records'):
        for i in T.query(r['g'],'intersects'):
            if AK[i][0] in(0,1,2,5):
                for p in shapely.get_parts(AL[i].intersection(r['g'])):
                    if p.geom_type=='Point': extra.append((p.x,p.y))
    if extra:
        ex=np.array(extra); k=cKDTree(gp).query(ex)[0]>4; gp=np.vstack([gp,ex[k]]); drv=np.r_[drv,np.ones(k.sum(),bool)]
    use=np.ones(len(gp),bool)
    for i,j in sorted(cKDTree(gp).query_pairs(2.2)): use[j]&=not use[i]
    for p,d,u in zip(gp,drv,use):
        if not u: continue
        pt=Point(p); i=T.nearest(pt); 
        if AL[i].distance(pt)>1.6 or not inE.contains(pt): continue
        s=AL[i].project(pt); w=3.4 if d else 1.3; w=min(w,AL[i].length*.8); hit[i].append((s,w,int(d)))
    fl=0
    for i,l in enumerate(AL):
        k,h=AK[i]; at=0; parts=[]
        for s,w,d in sorted(hit.get(i,[])):
            a,b=max(at,s-w/2),min(l.length,s+w/2)
            if b-a<.7: continue
            if a>at+.15: parts.append((at,a))
            A,B=l.interpolate(a),l.interpolate(b); add('g',(A.x+B.x)/2,(A.y+B.y)/2,r1([A.x,A.y,B.x,B.y]),k,round(min(max(h,1.5),2.6)*10),d); ng+=1; at=b
        if at<l.length-.15: parts.append((at,l.length))
        for a,b in parts:
            q=shapely.ops.substring(l,a,b)
            if q.length<.3: continue
            c=np.array(shapely.segmentize(q,60).coords)
            for z in range(0,len(c)-1,24): v=c[z:z+25]; m_=v.mean(0); add('f',*m_,k,round(h*10),r1(v)); fl+=q.length if z==0 else 0
    log('fences',round(fl),'m, gates',ng)
    # --- metro entrances: official outline of the stairs, name of the nearest station
    st=IN[IN['class']=='subway_station']; sp=shapely.get_coordinates(shapely.centroid(st.g.values)); sn=list(st.name); me=pd.read_parquet(f'{SRC}/od/me.parquet',columns=['geo_shape']); hole=[]; nm=collections.Counter(); shapely.prepare(U); shapely.prepare(bu)
    pk=shapely.get_coordinates(shapely.centroid(IN.g[IN['class']=='parking_entrance'].values))
    for g in shapely.transform(shapely.from_wkb(me.geo_shape.values),proj):
        for q in polys(shapely.make_valid(Polygon(g.coords) if g.geom_type=='LineString' and len(g.coords)>3 else g)):
            if not 4<q.area<90 or not inE.contains(q): continue
            c,a,l,w,re=rect(q)
            if l<2.6 or w<1.2 or l>14 or w>8 or Uin.intersects(q) or q.intersection(bu).area>.3*q.area: continue
            d=np.hypot(*(sp-c).T); i=int(d.argmin()); near=d[i]<170; u=np.array([np.cos(a),np.sin(a)]); e=[Point(c+u*s*(l/2+4)).buffer(2.2) for s in(1,-1)]; free=[-(x.intersection(bu).area*3+x.intersection(U).area) for x in e]; s=1 if free[0]>=free[1] else -1; n=sn[i] if near else ''; a2=float(np.arctan2(u[1]*s,u[0]*s)); w=min(w,4.6)
            hole.append(box(-l/2+.3,-w/2+.3,l/2+.0,w/2-.3)); hole[-1]=shapely.affinity.translate(shapely.affinity.rotate(hole[-1],a2,origin=(0,0),use_radians=True),*c); add('m',*c,round(a2,4),r1([l,w]),1 if n in GUIMARD else 0 if near else 2,n); nm[n]+=1
    log('metro entrances',sum(nm.values()),dict(nm.most_common(60)))
    # --- shrubs and flower beds, fountains, floodlights
    rng=np.random.default_rng(3); bush=[]
    for c,s,g in zip(LD['class'],LD.subtype,LD.g):
        if s=='shrub' and g.geom_type.endswith('Polygon') and inE.contains(g):
            n=min(400,int(g.area/3.2)+1); b=g.bounds; q=rng.uniform(b[:2],b[2:],(n*3,2)); q=q[shapely.contains_xy(g,q[:,0],q[:,1])][:n]; bush+=[(*v,1.) for v in q]
    shapely.prepare(bu); ub=U.buffer(.8,quad_segs=2); shapely.prepare(ub); bb=bu.buffer(.8,quad_segs=2); shapely.prepare(bb)
    if bush: B=np.array(bush); ok=~shapely.contains_xy(unary_union([U.buffer(.7),bu.buffer(.5),*[x[5] for x in P]]),B[:,0],B[:,1]); [add('b',*v[:2],int(rng.integers(6,15))) for v in B[ok]]
    log('shrubs',len(bush))
    for g,n in zip(IN.g[IN['class']=='fountain'],IN.name[IN['class']=='fountain']):
        c=g.centroid
        if inE.contains(c) and not ub.contains(c) and not bu.contains(c): add('o',c.x,c.y,round(float(np.clip(np.sqrt(g.area/3.14) if g.area>1 else 1.6,1,9))*10))
    stz=unary_union([Point(p).buffer(130) for p in(STADE['Parc des Princes'],STADE['Jean-Bouin'])])
    for c,a,l,w,g in big:
        if stz.contains(Point(c)): continue
        u=np.array([np.cos(a),np.sin(a)]); v=np.array([-u[1],u[0]])
        for s in(-.3,.3):
            for t in(-1,1):
                p=c+u*l*s+v*t*(w/2+5.5); pt=Point(p)
                if inE.contains(pt) and not ub.contains(pt) and not bb.contains(pt): add('l',*p,round(float(np.arctan2(-v[1]*t,-v[0]*t)),3))
    return O,unary_union(hole) if hole else Polygon()
def stadium(name,g,court):
    """Bowl between the street outline and the edge of the field, with one way in."""
    out=shapely.geometry.polygon.orient(Polygon(g.exterior)); inn=max((Polygon(h) for h in g.interiors),key=lambda q:q.area,default=None); c,a,l,w,_=rect(out)
    if inn is None or inn.area<500:
        cc,ca,cl,cw,_=court if court is not None else (c,a,40,20,1); inn=shapely.affinity.translate(shapely.affinity.rotate(box(-20,-10.5,20,10.5),ca,origin=(0,0),use_radians=True),*cc)
    ce=np.array(inn.centroid.coords[0]); _,ia,il,iw,_=rect(inn); u=np.array([np.cos(ia),np.sin(ia)]); n=72; Ro=[];Ri=[]
    for k in range(n):
        t=ia+2*np.pi*k/n; d=np.array([np.cos(t),np.sin(t)]); ray=LineString([ce,ce+d*400]); 
        for Q,L in((out,Ro),(inn,Ri)): p=[shapely.get_coordinates(x) for x in shapely.get_parts(ray.intersection(Q.exterior))]; p=np.vstack(p); L.append(p[np.hypot(*(p-ce).T).argmax()])
    return [name,r1(ce),round(float(ia),4),r1(Ro),r1(Ri)]
