"""Underpasses of the quays and of boulevard Exelmans, from the Overture/OpenStreetMap road segments: the whole line of each
carriageway (ramps included), the stretch that is covered, its direction, speed and height limits. Writes js/souterrains.js."""
import json
from levels import *
import shapely.ops
def oneway(r):
    for q in (r['access_restrictions'] if r['access_restrictions'] is not None else []):
        w=q.get('when') or {}
        if q['access_type']=='denied' and w.get('heading') in('backward','forward') and all(w.get(k) is None for k in('mode','vehicle','during')): return 1 if w['heading']=='backward' else -1
    return 0
def height(r):
    v=[x['value'] for q in (r['access_restrictions'] if r['access_restrictions'] is not None else []) for x in ((q.get('when') or {}).get('vehicle') if (q.get('when') or {}).get('vehicle') is not None else []) if x['dimension']=='height']
    return min(v) if v else None
R=load('segment'); R=R[(R.subtype=='road')&R['class'].isin(['primary','secondary'])]; out=[]
KEY=('New York','Chirac','Pompidou','Citroën','Exelmans')
for r in R.to_dict('records'):
    if not isinstance(r['name'],str) or not any(k in r['name'] for k in KEY): continue
    T=pieces(r,'is_tunnel'); g=r['g'].simplify(.05); x=[v for c in g.coords for v in c[:1]]
    if not T or sum(t.length for t in T)<40 or max(x)>1600: continue
    s=sorted(g.project(shapely.Point(t.coords[k])) for t in T for k in(0,-1)); sp=r['speed_limits']; sp=sp[0]['max_speed']['value'] if sp is not None else 50
    out.append(dict(n=r['name'],ow=oneway(r),h=height(r),v=int(sp),t=[round(s[0],1),round(s[-1],1)],p=[round(v,1) for c in shapely.segmentize(g,12).coords for v in c[:2]]))
# the open-air stretch between the Alma underpass and the next one: missing from the street graph too
B=shapely.box(1330,700,1640,765); st=json.load(open('../data/streets.json')); ST=shapely.STRtree([shapely.LineString(np.array(e[5]).reshape(-1,2)/10) for e in st['edges']])
for r in R.to_dict('records'):
    if r['class']!='primary' or not B.covers(r['g']) or pieces(r,'is_tunnel') or len(ST.query(r['g'].interpolate(.5,normalized=True),predicate='dwithin',distance=2)): continue
    out.append(dict(n=r['name'] if isinstance(r['name'],str) else '',ow=oneway(r),v=50,p=[round(v,1) for c in shapely.segmentize(r['g'].simplify(.05),12).coords for v in c[:2]]))
A=load('segment'); V=[]
for r in A[(A.subtype=='road')&(A['class']=='trunk')].to_dict('records'):
    if isinstance(r['name'],str) and 'riphérique' in r['name']:
        for t in pieces(r,'is_tunnel'):
            if t.length>20: V.append([round(v,1) for c in shapely.segmentize(t.simplify(.1),20).coords for v in c[:2]])
open('../js/souterrains.js','w').write('// Written by tools/souterrains.py: name, direction, height limit (m), speed limit, covered stretch (m along the line), line (x east, y north)\nexport const LIGNES = '+json.dumps(out,ensure_ascii=False,separators=(',',':')).replace('},{','},\n{')+';\n// covered stretches of the ring road, for the lane lines\nexport const VOIES = '+json.dumps(V,separators=(',',':'))+';\n')
for o in out: print(o['n'],o['ow'],o.get('h'),o['v'],o.get('t'),o['p'][:2],o['p'][-2:])
