"""Step 0: everything one window of the city is made of, downloaded into SRC (which holds zone.json: x0, y0, nx, ny, only).
python3 fetch.py SRC [step ...]      then   SRC=... DATA=... tools/paris.sh
ov/ Overture · od/ od2/ Ville de Paris · dem/ terrain tiles · mnt.npy mnh.npy IGN LiDAR HD · ign_rgb.npy ign_irc.npy IGN aerial photographs ·
track.pkl (the circuit, rebuilt from data/track.json) · pano/styles.npz (empty: façades then follow their neighbours and height)."""
import sys, os, io, gzip, json, math, time, pickle, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
import numpy as np, pyarrow as pa, pyarrow.parquet as pq, pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.compute as pc, shapely
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = sys.argv[1]; Z = json.load(open(f'{SRC}/zone.json'))
LON0, LAT0 = 2.2850, 48.8580; KX, KY = 111320*math.cos(math.radians(LAT0)), 111200.0
X0, Y0 = Z['x0'], Z['y0']; X1, Y1 = X0+Z['nx']*260, Y0+Z['ny']*260
ll = lambda x, y: (LON0+x/KX, LAT0+y/KY)
W, S = ll(X0-60, Y0-60); E, N = ll(X1+60, Y1+60)
for d in ('ov', 'od', 'od2', 'dem', 'pano'): os.makedirs(f'{SRC}/{d}', exist_ok=True)
def get(url, tries=5):
    for t in range(tries):
        try:
            raw = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'map-builder'}), timeout=180).read()
            return gzip.decompress(raw) if raw[:2] == b'\x1f\x8b' else raw
        except Exception as e:
            if t == tries-1: raise RuntimeError(f'{url}: {e}')
            time.sleep(3*2**t)
def done(f): return os.path.exists(f'{SRC}/{f}')

# ---------------------------------------------- Overture
RELEASE = os.environ.get('OVERTURE', '2026-12-16.0')
OV = dict(segment='transportation/type=segment', building='buildings/type=building', building_part='buildings/type=building_part', place='places/type=place', water='base/type=water', land='base/type=land', land_use='base/type=land_use', infrastructure='base/type=infrastructure', address='addresses/type=address')
def overture():
    whole = os.environ.get('OVERTURE_DIR')        # all of Paris downloaded once (reading the world's index takes 4 GB of memory)
    if whole:
        f = (pc.field('bbox', 'xmin') < E) & (pc.field('bbox', 'xmax') > W) & (pc.field('bbox', 'ymin') < N) & (pc.field('bbox', 'ymax') > S)
        for name in OV:
            if not done(f'ov/{name}.parquet'): pq.write_table(ds.dataset(f'{whole}/{name}.parquet').to_table(filter=f), f'{SRC}/ov/{name}.parquet')
        return
    proxy = os.environ.get('HTTPS_PROXY')
    s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', request_timeout=120, connect_timeout=30, **({'proxy_options': proxy} if proxy else {}))
    for name, path in OV.items():
        if done(f'ov/{name}.parquet'): continue
        d = ds.dataset(f'overturemaps-us-west-2/release/{RELEASE}/theme={path}', filesystem=s3, format='parquet')
        f = (pc.field('bbox', 'xmin') < E) & (pc.field('bbox', 'xmax') > W) & (pc.field('bbox', 'ymin') < N) & (pc.field('bbox', 'ymax') > S)
        t = d.to_table(filter=f, batch_readahead=2, fragment_readahead=2); pq.write_table(t, f'{SRC}/ov/{name}.parquet'); print('overture', name, t.num_rows, flush=True)

# ---------------------------------------------- Ville de Paris
API = 'https://opendata.paris.fr/api/explore/v2.1/catalog/datasets'
OD = dict(ar='les-arbres', ep='eclairage-public', fx='signalisation-tricolore', il='plan-de-voirie-ilots-directionnels', me='plan-de-voirie-acces-pietons-metro-et-parkings', mu='plan-de-voirie-murs', niv='plan-de-voirie-points-de-nivellement-etiquettes', pc='plan-de-voirie-portes-cocheres', pp='plan-de-voirie-passages-pietons', st='stationnement-voie-publique-emplacements', tp='plan-de-voirie-terre-pleins', tr='plan-de-voirie-trottoirs-emprises', vol='volumesbatisparis')
OD2 = dict(terr='terrasses-autorisations', kios='kiosques-de-presse', velib='velib-emplacement-des-stations', mat='etablissements-scolaires-maternelles', elem='etablissements-scolaires-ecoles-elementaires', col='etablissements-scolaires-colleges')
NPY = {'bancs_ENVIRONNEMENT': 'plan-de-voirie-mobiliers-urbains-jardinieres-bancs-corbeilles-de-rue', 'bornes_BORNE': 'plan-de-voirie-mobiliers-urbains-bornes-barrieres-potelets', 'abris_-': 'plan-de-voirie-mobiliers-urbains-abris-voyageurs-points-darrets-bus', 'kiosq_-': 'plan-de-voirie-mobiliers-urbains-kiosques-toilettes-publiques-panneaux-publicita'}
def export(dataset, fmt, geo):
    fields = [f['name'] for f in json.loads(get(f'{API}/{dataset}'))['fields']]
    g = next(f for f in (geo, 'geo_shape', 'geom', 'geo_point_2d', 'coordonnees_geo') if f in fields)
    q = urllib.parse.urlencode({'where': f'in_bbox({g}, {S}, {W}, {N}, {E})', 'limit': -1})
    return get(f'{API}/{dataset}/exports/{fmt}?{q}')
def metres(geoms): return shapely.transform(geoms, lambda a: np.column_stack([(a[:, 0]-LON0)*KX, (a[:, 1]-LAT0)*KY]))
def furniture(raw):
    """centre, long side, short side, direction of the long side"""
    t = pq.read_table(io.BytesIO(raw)); out = []
    for g in metres(shapely.from_wkb(t.column('geo_shape').to_pylist())):
        if g is None or g.is_empty: continue
        r = shapely.minimum_rotated_rectangle(g)
        if r.geom_type == 'Polygon':
            q = np.array(r.exterior.coords)[:4]; a, b = q[1]-q[0], q[2]-q[1]
            if np.hypot(*a) < np.hypot(*b): a, b = b, a
        elif r.geom_type == 'LineString': q = np.array(r.coords); a, b = q[-1]-q[0], np.zeros(2)
        else: q = np.array([r.coords[0]]); a = b = np.zeros(2)
        c = q.mean(0); out.append([c[0], c[1], np.hypot(*a), np.hypot(*b), math.atan2(a[1], a[0])])
    return np.array(out).reshape(-1, 5)
def paris():
    def one(job):
        f, dataset, fmt = job
        if done(f): return
        raw = export(dataset, 'json' if fmt == 'json' else 'parquet', 'geo_shape')
        if fmt == 'npy': np.save(f'{SRC}/{f}', furniture(raw))
        else: open(f'{SRC}/{f}', 'wb').write(raw)
        print('paris', f, len(raw), flush=True)
    jobs = [(f'od/{k}.parquet', v, 'parquet') for k, v in OD.items()] + [(f'od2/{k}.json', v, 'json') for k, v in OD2.items()] + [(f'od2/{k}.npy', v, 'npy') for k, v in NPY.items()]
    with ThreadPoolExecutor(3) as p: list(p.map(one, jobs))

# ---------------------------------------------- terrain tiles (Mapzen terrarium, zoom 15)
def dem():
    n = 2**15
    tx = lambda lon: int((lon+180)/360*n); ty = lambda lat: int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n)
    def one(t):
        x, y = t
        if not done(f'dem/{x}_{y}.png'): open(f'{SRC}/dem/{x}_{y}.png', 'wb').write(get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/15/{x}/{y}.png'))
    with ThreadPoolExecutor(8) as p: list(p.map(one, [(x, y) for x in range(tx(W)-1, tx(E)+2) for y in range(ty(N)-1, ty(S)+2)]))

# ---------------------------------------------- IGN: LiDAR heights and aerial photographs
WMS = 'https://data.geopf.fr/wms-r/wms'
def wms(layer, fmt, x0, y0, x1, y1, w, h):
    """the box in local metres, w by h pixels, north up"""
    a, b = ll(x0, y0); c, d = ll(x1, y1)
    return get(WMS+'?'+urllib.parse.urlencode(dict(SERVICE='WMS', VERSION='1.3.0', REQUEST='GetMap', LAYERS=layer, STYLES='', CRS='CRS:84', BBOX=f'{a},{b},{c},{d}', WIDTH=w, HEIGHT=h, FORMAT=fmt)))
def mosaic(w, h, step, fetch, shape=()):
    """w by h pixels filled by blocks of at most `step`, row 0 to the north"""
    out = None
    def one(q):
        i, j = q; return q, fetch(i, j, min(step, w-i), min(step, h-j))
    with ThreadPoolExecutor(4) as p:
        for (i, j), a in p.map(one, [(i, j) for i in range(0, w, step) for j in range(0, h, step)]):
            if out is None: out = np.zeros((h, w, *a.shape[2:]), a.dtype)
            out[j:j+a.shape[0], i:i+a.shape[1]] = a
    return out
def lidar():
    OFF = 10; w, h = X1-X0+1+2*OFF, Y1-Y0+1+2*OFF; left, top = X0-OFF-.5, Y1+OFF+.5          # pixel centres on whole metres
    for name, layer in (('mnt', 'IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.WGS84G'), ('mnh', 'IGNF_LIDAR-HD_MNH_ELEVATION.ELEVATIONGRIDCOVERAGE.WGS84G')):
        if done(f'{name}.npy'): continue
        def fetch(i, j, bw, bh):
            raw = wms(layer, 'image/x-bil;bits=32', left+i, top-j-bh, left+i+bw, top-j, bw, bh); assert len(raw) == 4*bw*bh, raw[:300]
            return np.frombuffer(raw, '<f4').reshape(bh, bw)
        a = mosaic(w, h, 1024, fetch)[::-1].copy()                                             # row 0 to the south
        bad = ~np.isfinite(a) | (a < -100) | (a > 1000)
        print('lidar', name, a.shape, 'holes', int(bad.sum()), 'range', float(a[~bad].min()), float(a[~bad].max()), flush=True)
        if bad.any():
            from scipy.ndimage import distance_transform_edt
            a = a[tuple(distance_transform_edt(bad, return_distances=False, return_indices=True))] if name == 'mnt' else np.where(bad, 0, a)
        np.save(f'{SRC}/{name}.npy', a.astype('f4'))
def photos():
    w, h = Z['nx']*520, Z['ny']*520
    for name, layer in (('ign_rgb', 'HR.ORTHOIMAGERY.ORTHOPHOTOS'), ('ign_irc', 'ORTHOIMAGERY.ORTHOPHOTOS.IRC')):
        if done(f'{name}.npy'): continue
        def fetch(i, j, bw, bh):
            raw = wms(layer, 'image/jpeg', X0+i/2, Y1-(j+bh)/2, X0+(i+bw)/2, Y1-j/2, bw, bh)
            return np.asarray(Image.open(io.BytesIO(raw)).convert('RGB'))[..., ::-1]           # blue, green, red
        np.save(f'{SRC}/{name}.npy', mosaic(w, h, 2048, fetch)); print('photographs', name, flush=True)

# ---------------------------------------------- what the chain also expects
def extras():
    T = json.load(open(f'{HERE}/../data/track.json')); P = np.array([p[:4] for p in T['pts']], float); c = P[:, :2]
    t = np.roll(c, -1, 0)-np.roll(c, 1, 0); t /= np.hypot(*t.T)[:, None]; n = np.column_stack([-t[:, 1], t[:, 0]])
    pickle.dump(dict(c=c, n=n, hw=P[:, 2], off=P[:, 3], street=[T['names'][p[4]] for p in T['pts']]), open(f'{SRC}/track.pkl', 'wb'))
    np.savez(f'{SRC}/pano/styles.npz', c=np.array([[1e7, 1e7]]), k=np.array([-1]), t=np.ones((1, 3)), h=np.zeros(1))

for step in sys.argv[2:] or ['extras', 'dem', 'overture', 'paris', 'lidar', 'photos']: globals()[step]()
print('done', SRC)
