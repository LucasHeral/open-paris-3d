"""Shared helpers: projection, terrain, Overture loaders."""
import math, os, numpy as np, pyarrow.parquet as pq, shapely
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
SRC = os.environ.get('SRC', 'src-data')
ZONE = tuple(map(int, os.environ.get('ZONE', '-2640,-2640,18,20').split(',')))      # west, south edge and size in 260 m tiles; tools/est.sh runs the same chain further east
DATA = os.environ.get('DATA', '../data')
LON0, LAT0 = 2.2850, 48.8580
KX, KY = 111320*math.cos(math.radians(LAT0)), 111200.0
def proj(a):                      # lon/lat -> local metres, x east, y north
    a = np.asarray(a); return np.column_stack([(a[:,0]-LON0)*KX, (a[:,1]-LAT0)*KY])
def load(t):
    d = pq.read_table(f'{SRC}/ov/{t}.parquet').to_pandas()
    d['g'] = shapely.transform(shapely.from_wkb(d.geometry.values), proj)
    if 'names' in d: d['name'] = [(n or {}).get('primary') if isinstance(n, dict) else None for n in d.names]
    return d
def dem_raw(xs, ys, z=15):
    """Raw terrarium elevation sampled at local coords."""
    n = 2**z; tiles = [tuple(map(int, f[:-4].split('_'))) for f in os.listdir(f'{SRC}/dem') if f.endswith('.png')]
    x0, y0 = min(t[0] for t in tiles), min(t[1] for t in tiles); x1, y1 = max(t[0] for t in tiles), max(t[1] for t in tiles)
    M = np.zeros(((y1-y0+1)*256, (x1-x0+1)*256))
    for x, y in tiles:
        a = np.asarray(Image.open(f'{SRC}/dem/{x}_{y}.png').convert('RGB')).astype(float)
        M[(y-y0)*256:(y-y0+1)*256, (x-x0)*256:(x-x0+1)*256] = a[...,0]*256+a[...,1]+a[...,2]/256-32768
    lon, lat = LON0+xs/KX, LAT0+ys/KY
    px = ((lon+180)/360*n-x0)*256-.5
    py = ((1-np.arcsinh(np.tan(np.radians(lat)))/np.pi)/2*n-y0)*256-.5
    return map_coordinates(M, [py, px], order=1, mode='nearest')
