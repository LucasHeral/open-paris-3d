"""Everything beyond the first map: takes what city.py and shops.py wrote for one or several wider windows (tools/paris.sh, one folder a window,
named in ZONES) and lays it on one grid of 260 m tiles that covers the whole city. data/paris.json is read at start: ground every 52 m, river,
bridges, street plan, addresses, parks. data/p-I-J.json hold the streets themselves, sixteen tiles a file in four blocks, read when one drives near
them and put away behind (js/paris.js). Streets that had to be left out are written in tools/paris_missing.txt.
ADD=1: the windows named in ZONES are added to what data/paris.json and data/p-*.json already hold; the tiles already there are not touched."""
import json, base64, numpy as np, os, glob, shapely, networkx as nx, collections
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt
from shapely.ops import unary_union
from pack import Pack, tris
from paris_read import block, join
O='../data'; CH=260; SC=.06; J=lambda d,f: json.load(open(f'{d}/{f}.json')); D=lambda s,t: np.frombuffer(base64.b64decode(s),t)
GX,GY,GNX,GNY=-4720,-4720,71,38; T0=J(O,'terrain'); OX,OY=T0['x0'],T0['y0']; EX,EY=OX+T0['cnx']*CH,OY+T0['cny']*CH
ADD=bool(os.environ.get('ADD')); E0=block(J(O,'paris')[0]) if ADD else None; OLD=np.array(E0['tiles'],int) if ADD else np.zeros(0,int)
outside=lambda x,y: (x>EX)|(y>EY)|(x<OX)|(y<OY)
def new(x,y):                                # beyond the first map and, when adding, beyond the tiles already published
    o=outside(x,y)
    return o&~np.isin((np.asarray(x)-GX).astype(int)//CH+GNX*((np.asarray(y)-GY).astype(int)//CH),OLD) if ADD else o
ZONES=os.environ['ZONES'].split(','); Z=[J(d,'zone') for d in ZONES]; own={}            # tile of the city -> window it comes from
gt=lambda z,k: (z['x0']+k%z['nx']*CH-GX)//CH+GNX*((z['y0']+k//z['nx']*CH-GY)//CH)
for n,z in enumerate(Z):
    for k in z['only']:
        if gt(z,k) not in OLD: own.setdefault(gt(z,k),n)
def tile(x,y): i,j=int((x-GX)//CH),int((y-GY)//CH); k=i+GNX*j; return k if 0<=i<GNX and 0<=j<GNY and k in own else -1
def close(x,y):                              # the tile, or the nearest one when the point falls just inside the first map
    k=tile(x,y)
    if k>=0: return k
    for r in(15,40,80):
        for a,b in((r,0),(0,r),(-r,0),(0,-r),(r,r),(-r,r),(r,-r),(-r,-r)):
            if tile(x+a,y+b)>=0: return tile(x+a,y+b)
    return -1
R={k:{} for k in sorted(own)}; put=lambda k,n,v: R[k].setdefault(n,[]).extend(v) if k>=0 else None; ONLY=sorted(own)
# the first map: its ground along the common edge, its streets, bridges and shop fronts
H0=D(T0['h'],'<u2').reshape(T0['ny'],T0['nx']).astype(float); old=J(O,'levels'); S0,SH0=J(O,'streets'),J(O,'shops'); sty=list(SH0['styles']); HG=np.full((GNY*26+1,GNX*26+1),np.nan)
def cen(d): g=D(d['h'],'<u2').reshape(d['ny'],d['nx']); j,i=np.nonzero(g); return np.column_stack([d['x']+i*2,d['y']+j*2])
OC=[cen(d) for d in old['decks']]; DK=[]; Q=[]; QH=[]; RP=[]; RI=[]; rn=0; seenR=set()
BASE={}; OC0=[]
if ADD:
    n0=len(S0['ctl']); S0['nodes']=S0['nodes']+[int(v) for v in E0['nodes']]; S0['ctl']=S0['ctl']+[int(v) for v in E0['ctl']]; S0['names']=S0['names']+E0['names']; sty+=[v for v in E0['styles'] if v not in sty]
    a,b,ow,cl,nm,n,pts,fl,nl,kb,lev=E0['e']; o=0
    for i in range(len(a)): q=o+int(n[i])*2; S0['edges'].append([int(a[i]),int(b[i]),int(ow[i]),int(cl[i]),int(nm[i]),pts[o:q].tolist()]); o=q
    OC0=[(lambda g,d: np.column_stack([d['x']+np.nonzero(g)[1]*2,d['y']+np.nonzero(g)[0]*2]))(d['h'].reshape(d['ny'],d['nx']),d) for d in E0['decks']]; OC+=OC0
    for f in glob.glob(f'{O}/p-*.json'):
        for key,b64 in J(O,os.path.basename(f)[:-5]).items():
            BASE[f,key]=b64
            for k,o in block(b64): gi,gj=k%GNX,k//GNX; HG[gj*26:gj*26+27,gi*26:gi*26+27]=o['H'].reshape(27,27)
    ONODE=cKDTree(np.array(S0['nodes']).reshape(-1,2))
    # houses already published: one that reached over the edge of an earlier lot is not built twice
    pub=[]
    for b64 in BASE.values():
        for k,o in block(b64):
            if 'b' in o:
                n,xy=o['b'][4],o['b'][5]; q=0
                for c_ in n.tolist():
                    if c_: pub.append(xy[q:q+c_].reshape(-1,2).mean(0))
                    q+=c_
    PUB=cKDTree(np.array(pub))
nd0=[tuple(S0['nodes'][i:i+2]) for i in range(0,len(S0['nodes']),2)]; idx={p:i for i,p in enumerate(nd0)}; CT=list(S0['ctl']); names=list(S0['names']); ni={n:i for i,n in enumerate(names)}; have={}; plen=lambda p: np.hypot(*np.diff(np.array(p).reshape(-1,2),axis=0).T).sum()
for e in S0['edges']: have.setdefault(frozenset((nd0[e[0]],nd0[e[1]])),[]).append(plen(e[5]))
G=nx.DiGraph(); add=lambda a,b,o: [G.add_edge(a,b) if o>=0 else 0, G.add_edge(b,a) if o<=0 else 0]
for e in S0['edges']: add(nd0[e[0]],nd0[e[1]],e[2])
E=[]; miss=[]; adr={}; tail=0; edge=0; nf=0
for zn,(DIR,z) in enumerate(zip(ZONES,Z)):
    X0,Y0,NX,NY=z['x0'],z['y0'],z['nx'],z['ny']; T,LV,S,SH=(J(DIR,f) for f in('terrain','levels','streets','shops')); loc={k:gt(z,k) for k in range(NX*NY)}; mine={k for k,g in loc.items() if own.get(g)==zn}; is_=lambda x,y: own.get(tile(x,y))==zn
    H=D(T['h'],'<u2').reshape(T['ny'],T['nx']).astype(float); a,b=(X0-GX)//10,(Y0-GY)//10; W=HG[b:b+T['ny'],a:a+T['nx']]; W[np.isnan(W)]=H[np.isnan(W)]
    # water, quays, bridges and tunnels, once each
    P=D(T['river']['p'],'<i4').reshape(-1,2); I=D(T['river']['i'],'<u4').reshape(-1,3); c=P[I].mean(1)*SC; ok=np.array([bool(new(*q)) and is_(*q) for q in c],bool).reshape(-1)
    if ok.any(): p,i,_=tris(P,I[ok]); p=p[:i.max()+1]; RP.append(p); RI.append(i+rn); rn+=len(p)
    for L,h in zip(T['quay'],T['quayh']):
        c=np.array(L).reshape(-1,2)/10; k=[bool(new(x,y)) and is_(x,y) for x,y in c]; a=None
        for i in range(len(c)):
            on=k[i] or (i+1<len(c) and k[i+1]) or (i>0 and k[i-1])
            if on and a is None: a=i
            if a is not None and (not on or i==len(c)-1):
                e=i if not on else i+1
                if e-a>1: Q.append(L[a*2:e*2]); QH.append(h[a:e])
                a=None
    OT=cKDTree(np.vstack(OC))
    for d in LV['decks']:
        c=cen(d); far=new(c[:,0],c[:,1]).mean(); dup=(OT.query(c)[0]<1.5).mean(); print('deck',d['k'],'at',c.mean(0).round(),'new',round(far,2),'already there',round(dup,2),'kept' if far>.03 and dup<.6 else '-')
        if far>.03 and dup<.6: DK.append(d); OC.append(c)
    # street plan, joined at the junctions both sides know
    nd=[tuple(S['nodes'][i:i+2]) for i in range(0,len(S['nodes']),2)]; cm={}
    if ADD: d_,i_=ONODE.query(np.array(nd)); nd=[nd0[i] if d<=20 else p for p,d,i in zip(nd,d_,i_)]     # a junction both know is the same one (2 m)
    base=max(CT)+1
    for e in S['edges']:
        c=np.array(e[5]).reshape(-1,2)/10; pr=(nd[e[0]],nd[e[1]]); l=plen(e[5]); nm=S['names'][e[4]]; m=c[len(c)//2]
        if any(abs(l-q)<30 for q in have.get(frozenset(pr),[])): continue
        if ADD and not new(c[:,0],c[:,1]).any(): continue
        if not new(c[:,0],c[:,1]).any() and not(c[:,0].max()>EX-420 or c[:,1].max()>EY-420 or c[:,0].min()<OX+420 or c[:,1].min()<OY+420): continue
        if any(new(x,y) and tile(x,y)<0 for x,y in c):
            if any(tile(x,y)>=0 for x,y in c): miss.append(('runs out of the map',nm,*m,l/10))
            continue
        if c[:,0].min()<X0+20 or c[:,1].min()<Y0+20 or c[:,0].max()>X0+NX*CH-20 or c[:,1].max()>Y0+NY*CH-20: continue
        have.setdefault(frozenset(pr),[]).append(l); E.append((e,c,pr,nm)); add(*pr,e[2])
        for i,p in zip(e[:2],pr): cm.setdefault(p,(S['ctl'][i],base))
    for p,(v,b) in cm.items():
        if p not in idx: idx[p]=None; adr[p]=-1 if v<0 else v+b
    CT.append(base+max(S['ctl'],default=0)); CT.append(-1)
    # what is drawn, tile by tile
    for k,o in J(DIR,'ground'):
        if k in mine: R[loc[k]]['g']=o
    bmap={}
    for k,L in J(DIR,'buildings'):
        for i,r in enumerate(L):
            c=np.array(r[4]).reshape(-1,2)/10
            if not new(c[:,0],c[:,1]).any() or (ADD and k not in mine and (loc[k] in OLD or not new(*c.mean(0)))): continue
            if ADD and PUB.query(np.array(r[4]).reshape(-1,2).mean(0))[0]<8: continue
            t=loc[k] if k in mine else close(*c.mean(0)) if own.get(loc[k]) is None else -1
            if t<0 or own[t]!=zn: continue
            edge+=k not in mine; q=R[t].setdefault('b',[]); bmap[(k,i)]=(t,len(q)); q.append(r)
    for s in SH['styles']:
        if s not in sty: sty.append(s)
    for k,L in SH['fronts']:
        for f in L:
            if (k,f[0]) in bmap: t,i=bmap[(k,f[0])]; put(t,'s',[[i,*f[1:4],sty.index(SH['styles'][f[4]]),f[5]]]); nf+=1
    at=lambda r: tile(r[0]/10,r[1]/10) if new(r[0]/10,r[1]/10) and is_(r[0]/10,r[1]/10) else -1
    for n,(src,w) in dict(t=(T['trees'],3),l=(S['lamps'],2),p=(S['parking'],3),bench=(SH['bench'],3),bins=(SH['bins'],3),shelter=(SH['shelter'],3),column=(SH['column'],3),panel=(SH['panel'],3),velib=(SH['velib'],3),kiosk=(SH['kiosk'],2),bol=(D(SH['bol'],'<i2') if isinstance(SH['bol'],str) else SH['bol'],2)).items():
        for r in np.array(src).reshape(-1,w): put(at(r),n,[int(x) for x in r])
    for r in S['poles']: put(at(r) if S['ctl'][r[3]]>=0 else -1,'f',[[r[0],r[1],nd[r[3]]]])
    for r in S['cross']: put(at(r),'c',[r])
    for r in SH['ter']: put(at(r),'ter',[r])
    for r in J(DIR,'places')['o']:
        if r[0]!='q': put(at(r[1:3]),'o',[r])
    for r in np.array(LV['walls']).reshape(-1,8): put(at(((r[0]+r[2])/2,(r[1]+r[3])/2)),'w',[int(v) for v in r])
    CE=D(LV['cells'],'<u4'); V=D(LV['v'],'<u2').reshape(-1,121); CX=NX*26
    for n,c in enumerate(CE):
        j,i=divmod(int(c),CX); k=i//26+NX*(j//26)
        if k in mine: h=R[loc[k]].setdefault('h',[[],[]]); h[0].append(i%26+26*(j%26)); h[1].append(V[n])
    A0=J(DIR,'addresses')
    for s,a,l in A0:
        for v in l.split(','):
            n,x,y=v.split(':')
            if new(int(x),int(y)) and is_(int(x),int(y)): ADR=globals().setdefault('ADRS',{}); ADR.setdefault((s,a),{})[n]=(int(x),int(y))
# a one-way street whose other end lies beyond the tiles we have is opened both ways, so that no street is a trap
big=max(nx.strongly_connected_components(G),key=len); weak=nx.node_connected_component(G.to_undirected(as_view=True),nd0[0]); opened=[]
for e,c,pr,nm in E:
    if pr[0] in weak and not(pr[0] in big and pr[1] in big): e[2]=0; add(*pr,0); opened.append((nm,*c[len(c)//2],plen(e[5])/10))
big=max(nx.strongly_connected_components(G),key=len); print('opened both ways',len(opened)); print('first plan whole:',all(p in big for p in nd0)); keep=[]
for e,c,pr,nm in E:
    if pr[0] in big and pr[1] in big: keep.append((e,c,pr,nm))
    else: miss.append(('no way back',nm,*c[len(c)//2],plen(e[5])/10))
nodes=[]; ctl=[]; ren={}
def node(p):
    if idx[p] is None: idx[p]=len(nd0)+len(ctl); nodes.extend(p); v=adr[p]; ctl.append(-1 if v<0 else ren.setdefault(v,max(S0['ctl'])+1+len(ren)))
    return idx[p]
EG=[]
for e,c,pr,nm in keep:
    if nm not in ni: ni[nm]=len(names); names.append(nm)
    EG.append([node(pr[0]),node(pr[1]),e[2],e[3],ni[nm],*e[5:]])
print('streets added',len(EG),'junctions',len(ctl),'names',len(names)-len(S0['names']),'inside the first map',sum(not new(c[:,0],c[:,1]).any() for _,c,_,_ in keep))
drawn={n for _,_,_,n in keep}|set(S0['names']); full=sorted({m[1] for m in miss if m[1]}-drawn); open('paris_missing.txt','w').write('Streets of the new tiles that are not in the street plan (the road is drawn, the GPS does not use it): reason, name, x, north, metres\n'+''.join(f'{r}\t{n or "-"}\t{x:.0f}\t{y:.0f}\t{l:.0f}\n' for r,n,x,y,l in sorted(miss,key=lambda m:(m[0],-m[4])))+'\nNames that appear nowhere in the plan: '+(', '.join(full) or 'none')+'\n\nOpened both ways because the map stops at one end: name, x, north, metres\n'+''.join(f'{n or "-"}\t{x:.0f}\t{y:.0f}\t{l:.0f}\n' for n,x,y,l in opened))
print('left out',collections.Counter(m[0] for m in miss),round(sum(m[4] for m in miss)),'m; names nowhere',len(full))
for k in ONLY:
    if 'f' in R[k]: R[k]['f']=[[x,y,(ctl[idx[p]-len(nd0)] if idx[p]>=len(nd0) else S0['ctl'][idx[p]]),idx[p]] for x,y,p in R[k]['f'] if idx.get(p) is not None]; R[k]['f']=[f for f in R[k]['f'] if f[2]>=0]
print('buildings',sum(len(r.get('b',[])) for r in R.values()),'across an edge',edge)
# ground: same height as the first map along the common edge
a,b=(OX-GX)//10,(OY-GY)//10; HG[b:b+T0['ny'],a:a+T0['nx']]=H0; HG=HG[tuple(distance_transform_edt(np.isnan(HG),return_distances=False,return_indices=True))]
# the laser sees through gratings, station roofs and railway openings: where a street falls into a pit and climbs out of it, the road goes straight on
fine={k:dict(zip(r['h'][0],range(len(r['h'][0])))) for k,r in R.items() if 'h' in r}; dg=[(d,D(d['h'],'<u2').reshape(d['ny'],d['nx'])) for d in DK+old['decks'] if d['k']=='o']
def bil(A,u,v): i,j=min(int(u),A.shape[1]-2),min(int(v),A.shape[0]-2); u-=i; v-=j; return (A[j,i]*(1-u)+A[j,i+1]*u)*(1-v)+(A[j+1,i]*(1-u)+A[j+1,i+1]*u)*v
def deck(x,y):
    for d,g in dg:
        i,j=int(round((x-d['x'])/2)),int(round((y-d['y'])/2))
        if 0<=i<d['nx'] and 0<=j<d['ny'] and g[j,i]: return float(g[j,i])
def gh(x,y):
    k=tile(x,y); u,v=(x-GX)/10,(y-GY)/10
    if k in fine:
        c=int(u)%26+26*(int(v)%26); n=fine[k].get(c)
        if n is not None: return bil(np.asarray(R[k]['h'][1][n]).reshape(11,11).astype(float),(u-int(u))*10,(v-int(v))*10)
    return bil(HG,u,v)
def way(r):                                  # ground or bridge at every step, whichever makes the smoothest road
    C=[[gh(*p)]+([q] if (q:=deck(*p)) else []) for p in r]; cost=[[0]*len(C[0])]; back=[]
    for a,b in zip(C[:-1],C[1:]): m=[min((cost[-1][i]+abs(v-w),i) for i,w in enumerate(a)) for v in b]; cost.append([x for x,_ in m]); back.append([i for _,i in m])
    i=int(np.argmin(cost[-1])); o=[i]
    for b in back[::-1]: i=b[i]; o.append(i)
    o=o[::-1]; return np.array([c[i] for c,i in zip(C,o)]),np.array([len(c)>1 and i==0 for c,i in zip(C,o)]),np.array(o)
at_n=collections.defaultdict(list)
for q,(e,c,pr,nm) in enumerate(keep): at_n[pr[0]].append((q,1)); at_n[pr[1]].append((q,-1))
def run(c):                                  # points every metre, with the distance from the start
    d=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(c,axis=0).T))]); t=np.arange(0,d[-1],1.); return np.column_stack([np.interp(t,d,c[:,0]),np.interp(t,d,c[:,1])])
def beyond(p,q,v):                           # forty metres of the street that goes on straightest
    best=None
    for n,s_ in at_n[p]:
        if n==q or keep[n][0][9]: continue
        r=run(keep[n][1][::s_])
        if len(r)>3 and (r[3]-r[0])@v>(best[0] if best else 1.8): best=((r[3]-r[0])@v,r)
    return best[1][:40] if best else np.zeros((0,2))
strips=[]
for q,(e,c,pr,nm) in enumerate(keep):
    if e[9]: continue
    r=run(c)
    if len(r)<4: continue
    A,B=beyond(pr[0],q,r[0]-r[3]),beyond(pr[1],q,r[-1]-r[-4]); r=np.vstack([A[::-1],r,B]); h,under,on=way(r); i=0
    while i<len(r)-3:
        if h[i]-h[i+2]>50:
            j=next((j for j in range(i+3,min(len(r),i+95)) if h[j]>h[i]-max(60,(j-i)*7) and h[j]-min(h[i:j])>70 and all(abs(h[min(len(r)-1,j+t)]-h[j])<40 for t in(1,2,3))),None)
            if j and max(h[i]-h[i:j])>70: strips.append((1,nm,r[i:j+1],np.linspace(h[i],h[j],j-i+1),max(4.5,max(e[6][::2]+e[6][1::2])/10)+3.5,(h[i]-min(h[i:j]))/100)); i=j; continue
        if h[i+2]-h[i]>50:                   # what the laser left of a bridge on the street that goes under it
            j=next((j for j in range(i+3,min(len(r),i+60)) if abs(h[j]-h[i])<max(60,(j-i)*7) and all(abs(h[min(len(r)-1,j+t)]-h[j])<40 for t in(1,2,3))),None)
            if j and max(h[i:j]-h[i])>70 and under[i:j].any() and not on[i:j].any(): strips.append((-1,nm,r[i:j+1],np.linspace(h[i],h[j],j-i+1),max(4.5,max(e[6][::2]+e[6][1::2])/10)+3.5,(h[i]-max(h[i:j]))/100)); i=j; continue
        i+=1
print('pits in the streets filled',len(strips)); [print('  ',nm,p[len(p)//2].round(),len(p),'m long',round(z,1),'m deep') for _,nm,p,_,_,z in strips]
SP=[(cKDTree(p),h,w*s_,s_) for s_,_,p,h,w,_ in strips]; SP=[(t,h,abs(w),s_) for t,h,w,s_ in SP]
def lift(P,V,more=0):
    V=np.asarray(V,float).copy()
    for t,h,w,s_ in SP:
        d,i=t.query(P,distance_upper_bound=w+more); on=np.isfinite(d); V[on]=(np.maximum if s_>0 else np.minimum)(V[on],h[i[on]])
    return V
if SP:
    j,i=np.mgrid[0:HG.shape[0],0:HG.shape[1]]; N=np.column_stack([GX+i.ravel()*10,GY+j.ravel()*10]); oldn=~new(N[:,0],N[:,1]); L_=lift(N,HG.ravel(),8); L_[oldn]=HG.ravel()[oldn]; HG=L_.reshape(HG.shape)
    for k,r in R.items():
        ox,oy=GX+k%GNX*CH,GY+k//GNX*CH
        if not any(len(t.query_ball_point([ox+130,oy+130],200+w)) for t,_,w,_ in SP): continue
        for n,c in enumerate(r.get('h',[[]])[0]): g=np.arange(121); r['h'][1][n]=np.round(lift(np.column_stack([ox+c%26*10+g%11,oy+c//26*10+g//11]),r['h'][1][n],1)).astype(int)
        for L,v in r.get('g',{}).items():
            if L!='kerb' and len(v)>2 and v[2]: v[2]=base64.b64encode(np.round(lift(D(v[0],'<i2').reshape(-1,2)*SC+[ox,oy],D(v[2],'<u2'),1)).astype('<u2').tobytes()).decode()
        if 'w' in r: a_=np.array(r['w']).reshape(-1,8); m_=(a_[:,:2]+a_[:,2:4])/20; ok_=np.array([not any(t.query(p)[0]<w-3 for t,_,w,_ in SP) for p in m_],bool); r['w']=[int(v) for v in a_[ok_].ravel()]
HG=np.round(HG)
P=Pack(); st=52; xs=np.arange(0,GNX*CH+1,st)/10; ys=np.arange(0,GNY*CH+1,st)/10; i,j=np.minimum(xs.astype(int),GNX*26-1),np.minimum(ys.astype(int),GNY*26-1); u,v=xs-i,(ys-j)[:,None]; far=(HG[np.ix_(j,i)]*(1-u)+HG[np.ix_(j,i+1)]*u)*(1-v)+(HG[np.ix_(j+1,i)]*(1-u)+HG[np.ix_(j+1,i+1)]*u)*v
gr=[]
for k in ONLY:
    g=R[k].get('g',{}).get('grass')
    if g: p=D(g[0],'<i2').reshape(-1,2)*SC+[GX+k%GNX*CH,GY+k//GNX*CH]; gr+=[shapely.Polygon(p[t]) for t in D(g[1],'<u2').reshape(-1,3)]
gr=unary_union([g.buffer(1.2) for g in gr if g.area>.5]).buffer(-3).buffer(2).simplify(3); gr=[np.round(np.array(g.exterior.coords[:-1])).astype(int) for g in shapely.get_parts(gr) if g.area>350]
e2=lambda n: [v for e in EG for v in e[n]]; mesh=lambda t: dict(zip('pih',(lambda p,i,h:(P.add(p,'<i4',2),P.add(i,'<u4',1,2),P.add(h,'<u2')))(*tris(D(t['p'],'<i4').reshape(-1,2),D(t['i'],'<u4'),D(t['h'],'<u2')))))
aa=[(s,a,l) for (s,a),l in sorted(globals().get('ADRS',{}).items())]; ax=[v for *_,l in aa for v in l.values()]
out=dict(x0=GX,y0=GY,nx=GNX,ny=GNY,sx=len(xs),sy=len(ys),h=P.add(np.round(far),'<u2'),tiles=P.add(ONLY),names=names[len(S0['names']):],styles=sty[len(SH0['styles']):],nodes=P.add(nodes,step=2),ctl=P.add(ctl),
 e=[P.add([e[n] for e in EG]) for n in(0,1,2,3,4)]+[P.add([len(e[5])//2 for e in EG]),P.add(e2(5),step=2),P.add(e2(6),step=2),P.add([e[7] for e in EG]),P.add(e2(8),step=2),P.add([e[9] for e in EG])],
 river=[P.add(np.concatenate(RP) if RP else [],step=2),P.add(np.concatenate(RI) if RI else [],'<u4',1,1)],quay=[P.add([len(q) for q in Q]),P.add([v for q in Q for v in q],step=2),P.add([v for q in QH for v in q])],
 parks=[P.add([len(g)*2 for g in gr]),P.add(np.concatenate(gr) if gr else [],step=2)],a=[[[s,a,','.join(l)] for s,a,l in aa],P.add(ax,step=2)],
 decks=[{**d,'h':P.add(D(d['h'],'<u2'),'<u2'),'a':mesh(d['a']),**({'b':mesh(d['b'])} if 'b' in d else {}),'w':P.add(d['w'],step=8)} for d in DK])
if not ADD:
    for f in glob.glob(f'{O}/p-*.json')+glob.glob(f'{O}/paris.json'): os.remove(f)
wr=lambda f,o: (open(f'{O}/{f}.json','w').write(json.dumps(o,separators=(',',':'))),os.path.getsize(f'{O}/{f}.json'))[1]
def whole():                                 # the plan already published, then what is new
    Q=Pack(); A=E0; n0=len(A['tiles']); cat=lambda a,b: np.concatenate([np.asarray(a,np.int64),np.asarray(b,np.int64)])
    N=block(P.done(out)); ee=[cat(a,b) for a,b in zip(A['e'],N['e'])]
    def mesh2(m): return dict(p=Q.add(m['p'],'<i4',2),i=Q.add(m['i'],'<u4',1,2),h=Q.add(m['h'],'<u2'))
    nr=len(A['river'][0])//2
    o=dict(x0=GX,y0=GY,nx=GNX,ny=GNY,sx=N['sx'],sy=N['sy'],h=Q.add(N['h'],'<u2'),tiles=Q.add(cat(A['tiles'],N['tiles'])),names=A['names']+N['names'],styles=A['styles']+N['styles'],nodes=Q.add(cat(A['nodes'],N['nodes']),step=2),ctl=Q.add(cat(A['ctl'],N['ctl'])),
     e=[Q.add(ee[n]) for n in(0,1,2,3,4)]+[Q.add(ee[5]),Q.add(ee[6],step=2),Q.add(ee[7],step=2),Q.add(ee[8]),Q.add(ee[9],step=2),Q.add(ee[10])],
     river=[Q.add(cat(A['river'][0],N['river'][0]),step=2),Q.add(cat(A['river'][1],np.asarray(N['river'][1],np.int64)+nr),'<u4',1,1)],quay=[Q.add(cat(A['quay'][0],N['quay'][0])),Q.add(cat(A['quay'][1],N['quay'][1]),step=2),Q.add(cat(A['quay'][2],N['quay'][2]))],
     parks=[Q.add(cat(A['parks'][0],N['parks'][0])),Q.add(cat(A['parks'][1],N['parks'][1]),step=2)],a=[A['a'][0]+N['a'][0],Q.add(cat(A['a'][1],N['a'][1]),step=2)],
     decks=[{**d,'h':Q.add(d['h'],'<u2'),'a':mesh2(d['a']),**({'b':mesh2(d['b'])} if 'b' in d else {}),'w':Q.add(d['w'],step=8)} for d in A['decks']+N['decks']])
    return Q.done(o)
first=wr('paris',[whole() if ADD else P.done(out)])
# one tile: flat columns of numbers wherever there are many
FL=dict(t=3,l=2,p=3,w=8,bench=3,bins=3,shelter=3,column=3,panel=3,velib=3,kiosk=2,bol=2)
def pack_tile(P,k):
    r=R[k]; o={n:r[n] for n in('c','f','o','ter') if r.get(n)}; gi,gj=k%GNX,k//GNX
    for n,w in FL.items():
        if r.get(n): a=np.array(r[n]).reshape(-1,w); a=a[np.lexsort((a[:,0],a[:,1]//400))] if n!='w' else a; o[n]=P.add(a,step=w)
    if 'g' in r:
        g=o['g']={}
        for L,v in r['g'].items():
            if L=='kerb': g[L]=[P.add([len(x) for x in v],mode=0),P.add([y for x in v for y in x],step=2)]; continue
            p,i,h=tris(D(v[0],'<i2').reshape(-1,2),D(v[1],'<u2'),D(v[2],'<u2') if len(v)>2 and v[2] else None); g[L]=[P.add(p,'<i2',2),P.add(i,'<u2',1,2)]+([P.add(h,'<u2')] if h is not None else [])
    B=r.get('b',[])
    if B: o['b']=[P.add([b[n] for b in B]) for n in(0,1,2,3)]+[P.add([len(b[4]) for b in B],mode=0),P.add([v for b in B for v in b[4]],step=2),''.join(b[5] for b in B),{i:b[6] for i,b in enumerate(B) if b[6]},[P.add([len(b[7] or []) for b in B],mode=0),P.add([v for b in B for v in b[7] or []],step=3)],[P.add([len(b[8]) if len(b)>8 else 0 for b in B],mode=0),P.add([v for b in B if len(b)>8 for v in b[8]],step=4)]]
    s=sorted(r.get('s',[]),key=lambda f:f[0])
    if s: o['s']=[P.add([f[n] for f in s]) for n in(0,1,2,3,4)]+[[f[5] for f in s]]
    o['H']=P.add(HG[gj*26:gj*26+27,gi*26:gi*26+27],'<u2')
    if 'h' in r: o['h']=[P.add(r['h'][0]),P.add(np.array(r['h'][1]),'<u2')]
    return o
F={}
for k in ONLY: i,j=k%GNX,k//GNX; F.setdefault((i//4,j//4),{}).setdefault((i//2,j//2),[]).append(k)
tot=[]
for (i,j),bl in F.items():
    o={}
    f=f'{O}/p-{i}-{j}.json'; o={key:v for (g,key),v in BASE.items() if g==f}
    for (a,b),ks in bl.items(): P=Pack(); key=f'{a}-{b}'; v=P.done([[k,pack_tile(P,k)] for k in ks]); o[key]=join(o[key],v) if key in o else v
    tot.append(wr(f'p-{i}-{j}',o))
print('paris.json',round(first/1e6,2),'MB;',len(tot),'files',round(sum(tot)/1e6,1),'MB, largest',round(max(tot)/1e6,2),'; tiles',len(ONLY),'=',round(sum(tot)/len(ONLY)/1e3),'kB each; shop fronts',nf)
