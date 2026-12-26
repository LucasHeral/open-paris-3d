"""Reads back what paris_pack.py wrote (the same format as js/paris.js): block(b64) -> the text with its arrays in place."""
import json, zlib, base64, numpy as np
TY=['<u2','<i2','<i4','<u4','u1']
def raw(b64):
    """the text and the bytes of the arrays, not yet read"""
    u=zlib.decompress(base64.b64decode(b64)); n=int.from_bytes(u[:4],'little'); return json.loads(u[4:4+n]),u[4+n:]
def join(a,b):
    """two blocks of tiles [[k, tile], ...] side by side: the arrays of the second are numbered after those of the first, no byte of either changes"""
    (A,x),(B,y)=raw(a),raw(b); n=len(A['a'])
    def shift(v):
        if isinstance(v,str): return f'@{int(v[1:])+n}' if v.startswith('@') else v
        if isinstance(v,list): return [shift(q) for q in v]
        if isinstance(v,dict): return {k:shift(q) for k,q in v.items()}
        return v
    j=json.dumps(dict(a=A['a']+B['a'],d=A['d']+shift(B['d'])),separators=(',',':'),ensure_ascii=False).encode(); z=zlib.compressobj(9,zlib.DEFLATED,15,9)
    return base64.b64encode(z.compress(len(j).to_bytes(4,'little')+j+x+y)+z.flush()).decode()
def block(b64):
    u=zlib.decompress(base64.b64decode(b64)); n=int.from_bytes(u[:4],'little'); J=json.loads(u[4:4+n]); b=np.frombuffer(u,np.uint8,offset=4+n)
    ends=np.flatnonzero(b<128); starts=np.r_[0,ends[:-1]+1]; o=np.zeros(len(b),np.int64); o[starts]=1; idx=np.cumsum(o)-1
    val=np.zeros(len(starts),np.int64); np.add.at(val,idx,(b&127).astype(np.int64)<<(7*(np.arange(len(b))-starts[idx]))); A=[]; q=0
    for t,l,step,mode in J['a']:
        v=val[q:q+l].copy(); q+=l
        if mode==1:
            v=np.where(v&1,-((v+1)>>1),v>>1)
            for s in range(step): v[s::step]=np.cumsum(v[s::step])
        elif mode==2:
            out=np.empty(l,np.int64); top=-1
            for i,x in enumerate(v.tolist()):
                w=top+1-x; out[i]=w
                if w>top: top=w
            v=out
        A.append(v.astype(TY[t]))
    def put(v):
        if isinstance(v,str): return A[int(v[1:])] if v.startswith('@') else v
        if isinstance(v,list): return [put(x) for x in v]
        if isinstance(v,dict): return {k:put(x) for k,x in v.items()}
        return v
    return put(J['d'])
