"""Real shops, cafés, schools, terraces and street furniture -> data/shops.json. Sources: Overture places, Ville de Paris (terrasses, écoles, plan de voirie)."""
import sys; sys.path.insert(0,'.')
from common import *
import json,re,unicodedata,collections,base64
from scipy.spatial import cKDTree
X0,Y0=ZONE[:2]; X1,Y1=X0+ZONE[2]*260,Y0+ZONE[3]*260
nm=lambda s: re.sub(r'[^a-z0-9]+',' ',unicodedata.normalize('NFD',s or '').encode('ascii','ignore').decode().lower()).strip()
AB={'av':'avenue','ave':'avenue','bd':'boulevard','bld':'boulevard','blvd':'boulevard','r':'rue','pl':'place','sq':'square','st':'saint','ste':'sainte','gal':'general','dr':'docteur','pdt':'president','imp':'impasse','fg':'faubourg'}
key=lambda s:' '.join(AB.get(w,w) for w in nm(s).split() if w not in('de','du','des','la','le','l','d','les'))
AD={}
for street,arr,L in json.load(open(f'{DATA}/addresses.json')):
    for v in L.split(','): n,x,y=v.split(':'); AD.setdefault((key(street),re.sub(r'\D','',n)),[]).append((float(x),float(y)))
def addr(t,p=None):
    m=re.match(r'\s*(\d+)\s*(?:bis|ter|quater|[a-dA-D])?(?:\s*[-/,]\s*\d+)?\s*,?\s+(.+)',t or '')
    if not m: return None
    s=re.sub(r'\b75\d{3}\b.*|,.*|\bparis\b.*','',m[2],flags=re.I); c=AD.get((key(s),m[1]))
    if not c: return None
    return min(c,key=lambda q:np.hypot(q[0]-p[0],q[1]-p[1])) if p is not None else c[0]
CAT={'restaurant':'resto','casual_eatery':'resto','fast_food_restaurant':'fast','cafe':'cafe','coffee_shop':'coffee','bar':'cafe','lounge':'cafe','smoothie_juice_bar':'coffee','fashion_and_apparel_store':'mode','department_store':'mode','sporting_goods_store':'sport','pharmacy_and_drug_store':'pharma','bank_or_credit_union':'banque','real_estate_service':'immo','food_and_beverage_store':'epicerie','convenience_store':'super','warehouse_club_store':'super','flowers_and_gifts_store':'fleur','books_music_and_video_store':'livre','vision_or_eye_care_clinic':'optic','hardware_home_and_garden_store':'deco','electronics_store':'electro','laundry_service':'press','hotel':'hotel','personal_care_and_beauty_store':'beaute','personal_or_beauty_service':'coiff','art_gallery':'galerie','arts_crafts_and_hobby_store':'deco','toys_and_games_store':'jouet','specialty_store':'deco','second_hand_store':'mode','office_supply_store':'livre','animal_and_pet_store':'deco','auto_dealer':'auto','vehicle_dealer':'auto','automotive_service':'auto','gym':'sport','fitness_studio':'sport','movie_theater':'cine','theatre_venue':'cine','library':'biblio','museum':'musee','embassy':'ambass','post_office':'poste','christian_place_of_worship':'eglise','elementary_school':'ecole','preschool':'ecole','high_school':'ecole','shopping':'mode','shipping_or_delivery_service':'poste','travel_service':'immo','printing_service':'livre'}
KW=[(r'boulang|patiss|\bpaul\b|kayser|macaron|laduree|gateau|cake|brioche|\bpain\b','boul'),(r'chocolat|confiser|jeff de bruges|leonidas|lindt|foucher|lenotre|glace|amorino|bachir','choc'),(r'nicolas\b|\bcave\b|cavavin|\bvins?\b|caviste|repaire de bacchus','vin'),(r'boucher|charcut|traiteur|volaill','bouch'),(r'poisson','bouch'),(r'primeur|fruits?\b|legume|marche\b','primeur'),(r'fromag|androuet','fromage'),(r'franprix|monop|carrefour|picard|casino|naturalia|bio c bon|biocoop|g20|\bu express|intermarche|auchan|lidl|super ?marche','super'),(r'pharmac','pharma'),(r'optic|lunett|krys|afflelou|atol','optic'),(r'fleur|floral','fleur'),(r'librair|maison de la presse|papeter','livre'),(r'tabac|\bpresse\b|loto','tabac'),(r'coiff|hair|barb(er|ier)|jean louis david|dessange|franck provost|saint algue|ongl|nail|instit','coiff'),(r'parfum|sephora|marionnaud|nocibe|occitane|guerlain|diptyque|kiehl|aesop|jo malone|cosmeti|yves rocher','beaute'),(r'bijou|joaill|horlog|swarovski|histoire d or|pandora|montre|maty','bijou'),(r'pressing|laverie|blanchiss','press'),(r'bnp|\blcl\b|societe generale|credit|caisse d epargne|cic\b|banque|hsbc|barclays','banque'),(r'hotel\b','hotel'),(r'sushi|pizz|bistro|brasserie|restaurant|traiteur asi|thai','resto'),(r'cafe\b|starbucks','cafe'),(r'chauss|minelli|bocage|eram|andre\b','chauss'),(r'ecole|college|lycee|maternelle','ecole'),(r'la poste','poste'),(r'jouet|oxybul|grande recre|jacadi|petit bateau|bonpoint|du pareil','jouet')]
BAD=re.compile(r'docteur|\bdr\b|cabinet|avocat|consult|conseil|syndic|depann|serrur|plomb|electricien|demenag|osteo|kine|psych|dentis|notaire|taxi|vtc|marabout|holding|\bsci\b|association|parking|location|coach|photograph|immeuble|\bsarl\b.*invest|domicile|formation|medecin|institut de beaute a domicile')
def style(cat,name,strict=1):
    n=nm(name)
    for r,s in KW:
        if re.search(r'\b(?:'+r+')',n): return s
    return CAT.get(cat)
def tidy(n):
    n=re.sub(r'\s*[-–|(,].*$','',n) if len(n)>22 else n; n=re.sub(r'\s+(paris|passy|auteuil)?\s*(75)?(0?16|116)(e|eme|ème)?$','',n,flags=re.I).strip(); n=re.sub(r'\s+paris$','',n,flags=re.I)
    if n.isupper() and len(n)>4: n=' '.join(w.capitalize() if w not in('DE','DU','DES','LA','LE','ET','LES') or i==0 else w.lower() for i,w in enumerate(n.split()))
    return n[:30].strip()
out=[]                                  # [prio, x, y, style, name]
d=load('place'); q=shapely.get_coordinates(d.g.values); inb=(q[:,0]>X0+20)&(q[:,0]<X1-20)&(q[:,1]>Y0+20)&(q[:,1]<Y1-20); na=0
for r,p in zip(d[inb].to_dict('records'),q[inb]):
    n=r['name']; c=r['basic_category']
    if not n or r['operating_status'] in('permanently_closed','temporarily_closed') or BAD.search(nm(n)): continue
    s=style(c,n)
    if not s or (CAT.get(c) is None and c not in(None,) and s not in('boul','pharma','super','banque','ecole')): continue
    if r['confidence']<(.62 if s in('super','banque','pharma','boul','ecole') else .76): continue
    a=r['addresses'][0]['freeform'] if r['addresses'] is not None and len(r['addresses']) else None; z=addr(a,p); na+=z is not None
    if z is not None and np.hypot(z[0]-p[0],z[1]-p[1])<120: p=z
    out.append([r['confidence'],p[0],p[1],s,tidy(n)])
print('places',len(out),'address matched',na)
P1=lambda r:proj([[r['geo_point_2d']['lon'],r['geo_point_2d']['lat']]])[0]; T=json.load(open(f'{SRC}/od2/terr.json')); ter=[]; seen={}
for r in T:
    if not r['geo_point_2d']: continue
    p=P1(r); n=r['nom_enseigne'] or r['nom_societe']; t=r['typologie'] or ''
    if not(X0+20<p[0]<X1-20 and Y0+20<p[1]<Y1-20): continue
    L,wd=r['longueur'] or 3,r['largeur'] or 1
    if 'TERRASSE' in t and 'FERM' not in t and wd>=.5: ter.append([p[0],p[1],min(L,14),min(wd,4),1 if 'STATIONNEMENT' in t else 0])
    elif 'TALAGE' in t: ter.append([p[0],p[1],min(L,8),min(wd,1.5),2])
    if n and not BAD.search(nm(n)) and not re.match(r'^(sarl|sas|sa|eurl|snc|sasu)\b',nm(n)):
        s=style(None,n) or ('cafe' if 'TERRASSE' in t and re.search(r'cafe|bar|tabac',nm(n)) else 'resto' if 'TERRASSE' in t else 'epicerie'); k=(nm(n),round(p[0]/40),round(p[1]/40))
        if k not in seen: seen[k]=1; out.append([1.2,p[0],p[1],s,tidy(n)])
print('with terraces',len(out))
sch={}
for f,lab in(('mat','École maternelle'),('elem','École élémentaire'),('col','Collège')):
    for r in json.load(open(f'{SRC}/od2/{f}.json')):
        p=P1(r); poly='Poly' in (r['type_etabl'] or ''); sch[(round(p[0]/15),round(p[1]/15),lab if not poly else 'p')]=[2,p[0],p[1],'ecole',('École polyvalente' if poly else lab if f!='col' else 'Collège '+r['libelle'].split('(')[0].strip().title())]
out+= list(sch.values()); out.sort(key=lambda r:-r[0]); keep=[]; g=collections.defaultdict(list)
for r in out:
    k=nm(r[4]).replace(' ',''); cx,cy=round(r[1]/60),round(r[2]/60); dup=False
    for i in(-1,0,1):
        for j in(-1,0,1):
            for o in g[(cx+i,cy+j)]:
                a=nm(o[4]).replace(' ',''); dd=np.hypot(o[1]-r[1],o[2]-r[2])
                if dd<60 and (a==k or (len(k)>4 and len(a)>4 and (a in k or k in a))) or (dd<25 and r[3]==o[3]=='ecole') or (dd<14 and r[3]==o[3] and r[3] in('banque','pharma','super')): dup=True
    if not dup: keep.append(r); g[(cx,cy)].append(r)
print('kept',len(keep),collections.Counter(r[3] for r in keep).most_common()); st=sorted({r[3] for r in keep})
# ---- furniture
L=lambda f:np.load(f'{SRC}/od2/{f}.npy'); C,B,A,Q=L('bancs_ENVIRONNEMENT'),L('bornes_BORNE'),L('abris_-'),L('kiosq_-'); ib=lambda a:a[(a[:,0]>X0+5)&(a[:,0]<X1-5)&(a[:,1]>Y0+5)&(a[:,1]<Y1-5)]; C,B,A,Q=map(ib,(C,B,A,Q))
def thin(a,r):
    t=cKDTree(a[:,:2]); dead=np.zeros(len(a),bool)
    for i,n in enumerate(t.query_ball_point(a[:,:2],r)):
        if not dead[i]:
            for j in n:
                if j>i: dead[j]=True
    return a[~dead]
bench=thin(C[(C[:,2]>1.7)&(C[:,2]<2.6)&(C[:,3]>.35)&(C[:,3]<1.05)],1); bins=thin(C[(C[:,2]>.5)&(C[:,2]<.9)&(C[:,3]>.52)],2); bol=thin(B[(B[:,2]>.12)&(B[:,2]<.62)&(B[:,3]>.1)],.9); sh=thin(A[(A[:,2]>3.5)&(A[:,2]<6)&(A[:,3]>1.2)&(A[:,3]<2.7)],4); col=thin(Q[(Q[:,2]>1.4)&(Q[:,2]<1.8)&(Q[:,3]>1.3)],3); mu=thin(Q[(Q[:,2]>1.05)&(Q[:,2]<1.45)&(Q[:,3]>.1)&(Q[:,3]<.5)],2)
ki=[P1(r) for r in json.load(open(f'{SRC}/od2/kios.json'))]; ve=[(proj([[r['coordonnees_geo']['lon'],r['coordonnees_geo']['lat']]])[0],r['capacity']) for r in json.load(open(f'{SRC}/od2/velib.json'))]; b64=lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
fur=lambda a:[int(round(v)) for r in a for v in(r[0]*10,r[1]*10,(math.degrees(r[4])%180))]
print('bench',len(bench),'bins',len(bins),'bollards',len(bol),'shelters',len(sh),'columns',len(col),'panels',len(mu),'kiosks',len(ki),'velib',len(ve),'terraces',len(ter))
json.dump(dict(styles=st,shops=[[st.index(r[3]),r[4],round(r[1]*10),round(r[2]*10)] for r in keep],ter=[[round(a*10),round(b*10),round(c*10),round(e*10),f] for a,b,c,e,f in ter],bench=fur(bench),bins=fur(bins),shelter=fur(sh),column=fur(col),panel=fur(mu),kiosk=[int(round(v*10)) for p in ki if X0<p[0]<X1 and Y0<p[1]<Y1 for v in p],velib=[int(round(v)) for p,c in ve if X0<p[0]<X1 and Y0<p[1]<Y1 for v in(p[0]*10,p[1]*10,c)],bol=b64(np.round(bol[:,:2]*10).astype('<i2')) if max(X1,Y1)<=3276 else [int(v) for v in np.round(bol[:,:2]*10).ravel()]),open(f'{DATA}/shops.json','w'),ensure_ascii=False,separators=(',',':'))
print(os.path.getsize(f'{DATA}/shops.json')/1e6,'MB'); 
for t in((-404,20),): print([r[4]+'/'+r[3] for r in keep if np.hypot(r[1]-t[0],r[2]-t[1])<120][:60])
# ---- give each shop a stretch of the right façade: data/fronts.json = {chunk: [[building, edge, from, to, style, name], …]}
from shapely.strtree import STRtree
WD=dict(super=10,banque=7,resto=6.2,cafe=7,mode=5.6,hotel=8,ecole=14,poste=8,auto=9,cine=10,musee=9,biblio=9,pharma=6.5,ambass=6,epicerie=5,immo=4.8,coiff=4.6,boul=5.4); SKIP={'eglise'}
E=[]; L=[]
for k,bl in json.load(open(f'{DATA}/buildings.json')):
    for bi,r in enumerate(bl):
        R=np.array(r[4]).reshape(-1,2)/10; n=len(R)
        if n<3 or (r[2] or 0)>25 or max(r[1]/10,2.5)<2.6: continue
        for i in range(n):
            a,b=R[i],R[(i+1)%n]; l=np.hypot(*(b-a))
            if r[5][i]=='1' or l<3: continue
            E.append((k,bi,i,a,b,l)); L.append(shapely.LineString([a,b]))
tr=STRtree(L); print('street walls',len(E)); T2=shapely.unary_union([]); on=collections.defaultdict(list); lost=0
SL=[]; S_=json.load(open(f'{DATA}/streets.json'))
for e in S_['edges']:
    p=np.array(e[5]).reshape(-1,2)/10
    if len(p)>1: SL.append(shapely.LineString(p))
st_=STRtree(SL)
for r in keep:
    if r[3] in SKIP: continue
    p=shapely.Point(r[1],r[2]); c=tr.query(p.buffer(18)); best=None; bd=1e9
    s=st_.nearest(p); sp=SL[s].interpolate(SL[s].project(p)); 
    for i in c:
        k,bi,ei,a,b,l=E[i]; d=L[i].distance(p); m=(a+b)/2; t=(b-a)/l; nrm=np.array([t[1],-t[0]]); q=L[i].interpolate(L[i].project(p)); v=np.array([sp.x-q.x,sp.y-q.y]); f=abs(v@nrm)/(np.hypot(*v)+1e-6)
        cost=d+7*(1-f)+(4 if l<4.5 else 0)+.12*np.hypot(*v)
        if cost<bd: bd=cost; best=i
    if best is None or L[best].distance(p)>15: lost+=1; continue
    on[best].append([L[best].project(p),r[0],r[3],r[4]])
F=collections.defaultdict(list); nk=nd=0; PRI={'immo':-.3,'coiff':-.25,'galerie':-.15,'auto':-.2,'ambass':-.2}
for i,L_ in on.items():
    k,bi,ei,a,b,l=E[i]; room=l-.7; L_.sort(key=lambda v:-(v[1]+PRI.get(v[2],0))); use=[]; need=0
    for v in L_:
        w=min(WD.get(v[2],5.2),room)
        if need+max(3.1,w*.62)<=room+.01: use.append([v[0],w,v]); need+=max(3.1,w*.62)
        else: nd+=1
    if not use: nd+=0; continue
    tot=sum(u[1] for u in use); f=min(1,room/tot); use.sort(key=lambda u:u[0]); W=[u[1]*f for u in use]; x=[u[0]-w/2 for u,w in zip(use,W)]
    for _ in range(60):
        for j in range(len(x)):
            x[j]=min(max(x[j],.35),l-.35-W[j])
            if j and x[j]<x[j-1]+W[j-1]: m_=(x[j-1]+W[j-1]-x[j])/2; x[j-1]-=m_; x[j]+=m_
    x[0]=max(.3,x[0])
    for j in range(1,len(x)): x[j]=max(x[j],x[j-1]+W[j-1])
    ov=x[-1]+W[-1]-(l-.3)
    if ov>0: x=[v-ov*(n_+1)/len(x) for n_,v in enumerate(x)]; x[0]=max(.2,x[0])
    for u,w,p0 in zip(use,W,x): F[k].append([bi,ei,round(max(.2,p0)*10),round(min(l-.2,p0+w)*10),st.index(u[2][2]),u[2][3]]); nk+=1
print('fronts',nk,'no room',nd,'no wall',lost); D_=json.load(open(f'{DATA}/shops.json')); D_['fronts']=[[k,sorted(v)] for k,v in sorted(F.items())]; D_.pop('shops',None); json.dump(D_,open(f'{DATA}/shops.json','w'),ensure_ascii=False,separators=(',',':')); print(os.path.getsize(f'{DATA}/shops.json')/1e6,'MB'); print(sorted([len(v) for v in F.values()])[-8:])
for r in F.get(int((-404-X0)//260)+ZONE[2]*int((20-Y0)//260),[])[:40]: print(r[5],st[r[4]],r[2:4],end=' | ')
