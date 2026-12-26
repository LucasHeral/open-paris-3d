"""Small numbers in a small room: arrays of integers written as differences in one to five bytes each, beside a JSON text, the whole deflated.
js/paris.js reads it back. A block is: length of the text (4 bytes), text, arrays. The text is {a:[[type, length, step, mode], ...], d: ...};
'@3' in d stands for the array no 3. Modes: 0 as is, 1 difference with the value `step` places before, 2 triangle corners counted back from the
highest corner met so far (tris() below numbers them in the order they come)."""
import json, zlib, base64, numpy as np
TY=['<u2','<i2','<i4','<u4','u1']
def leb(v):
    v=v.astype(np.uint64); out=np.zeros((len(v),5),np.uint8); n=np.ones(len(v),int)
    for i in range(5): out[:,i]=(v>>np.uint64(7*i))&np.uint64(127); n=np.where(v>>np.uint64(7*i)>0,i+1,n)
    n=np.maximum(n,1); m=np.arange(5)[None]<n[:,None]; out[np.arange(5)[None]<(n-1)[:,None]]|=128; return out[m].tobytes()
class Pack:
    def __init__(s): s.a=[]; s.b=[]
    def add(s,v,t='<i4',step=1,mode=1):
        v=np.asarray(v,np.int64).ravel()
        if mode==1: d=v.copy(); d[step:]-=v[:-step]; d=np.where(d<0,-2*d-1,2*d)
        elif mode==2: h=np.maximum.accumulate(np.concatenate([[-1],v]))[:-1]+1; d=h-v; assert (d>=0).all()
        else: d=v; assert (d>=0).all()
        s.a.append([TY.index(t),len(v),step,mode]); s.b.append(leb(d)); return f'@{len(s.a)-1}'
    def done(s,d):
        j=json.dumps(dict(a=s.a,d=d),separators=(',',':'),ensure_ascii=False).encode(); z=zlib.compressobj(9,zlib.DEFLATED,15,9); return base64.b64encode(z.compress(len(j).to_bytes(4,'little')+j+b''.join(s.b))+z.flush()).decode()
def tris(p,i,h=None):
    """corners renumbered in the order the triangles use them"""
    i=np.asarray(i).ravel(); u,f=np.unique(i,return_index=True); o=u[np.argsort(f)]; m=np.zeros(len(p),np.int64); m[o]=np.arange(len(o)); return p[o],m[i],None if h is None else h[o]
