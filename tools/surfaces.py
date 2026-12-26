# Photo surfaces (Poly Haven, CC0) and the map of streets that are really paved with setts (Overture road_surface) -> data/surfaces.json
import shapely.ops
import sys,io,json,base64,urllib.request as u,numpy as np,pyarrow.parquet as pq,shapely
from PIL import Image,ImageDraw,ImageFilter
SEG,OUT=sys.argv[1:3]; B=lambda im,q:base64.b64encode((lambda b:(im.save(b,'WEBP',quality=q),b.getvalue())[1])(io.BytesIO())).decode()
def get(n,k): return Image.open(io.BytesIO(u.urlopen(u.Request(f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{n}/{n}_{k}_1k.jpg',headers={'User-Agent':'Mozilla/5.0'}),timeout=40).read())).convert('RGB')
def even(im,mean,sat,flat,gain):          # neutral colour, no large blotches that would show the tiling
    a=np.asarray(im,float); t=np.tile(a,(3,3,1)); lo=np.asarray(Image.fromarray(t.astype('uint8')).resize((384,384)).filter(ImageFilter.GaussianBlur(14)).resize((3072,3072),Image.BICUBIC),float)[1024:2048,1024:2048]
    a=a-(lo-lo.mean((0,1)))*flat; g=a.mean(2,keepdims=True); a=g+(a-g)*sat; a=(a-a.mean((0,1)))*gain+np.array(mean); return Image.fromarray(a.clip(0,255).astype('uint8'))
out={}
for k,n,mean,sat,flat,gain in [('cob','patterned_cobblestone',(112,108,102),.45,.85,1.25),('road','tarred_gravel',(92,91,89),.25,.9,1.0),('walk','asphalt_04',(136,134,130),.3,.8,1.1)]:
    out[k]=[B(even(get(n,'diff'),mean,sat,flat,gain),78),B(get(n,'nor_gl'),76)]
WID={'primary':15,'secondary':13,'tertiary':11,'residential':9,'unclassified':9,'living_street':8,'service':6,'pedestrian':9}
X0=Y0=-2640; W,H=2340,2600; m=Image.new('L',(W*2,H*2)); d=ImageDraw.Draw(m); kx=111320*np.cos(np.radians(48.858)); n=0
for r in pq.read_table(SEG,columns=['class','road_surface','geometry','subtype','names']).to_pylist():
    if r['subtype']!='road' or r['class'] not in WID or not r['road_surface']: continue
    L=shapely.from_wkb(r['geometry']); c=shapely.get_coordinates(L); c=np.c_[(c[:,0]-2.285)*kx,(c[:,1]-48.858)*111200]
    for s in r['road_surface']:
        if s['value']!='paving_stones': continue
        a,b=s.get('between') or (0,1); g=shapely.ops.substring(shapely.LineString(c),a,b,normalized=True)
        q=[(x-X0,H*2-(y-Y0)) for x,y in shapely.get_coordinates(g)]
        if len(q)>1: w=WID[r['class']]; d.line(q,fill=255,width=w,joint='curve'); [d.ellipse((x-w/2,y-w/2,x+w/2,y+w/2),fill=255) for x,y in q]; n+=1
out['mask']=B(m.resize((W,H),Image.BOX),70); json.dump(out,open(OUT,'w')); print(n,'paved stretches',{k:len(str(v))//1024 for k,v in out.items()},np.asarray(m).mean()/255); m.resize((585,650)).save(sys.argv[3])
