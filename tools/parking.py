"""Parked cars point the way their side of the street runs. Works on data/streets.json; run after city.py."""
import json, numpy as np
from scipy.spatial import cKDTree
import os; f=os.environ.get('DATA','../data')+'/streets.json'; d=json.load(open(f)); PK=np.array(d['parking'],float).reshape(-1,3); fl=PK[:,2]>=1000; A=np.radians(PK[:,2]%1000); C=PK[:,:2]/10
P=[];T=[];O=[];W=[]
for e in d['edges']:
    if e[9]>=2: continue
    p=np.array(e[5],float).reshape(-1,2)/10
    if len(p)<2: continue
    t=np.gradient(p,axis=0); t/=np.hypot(*t.T)[:,None]+1e-9; lr=np.array(e[8],float).reshape(-1,2)/10; P.append(p); T.append(t); O+=[e[2]]*len(p); W.append(lr)
P,T,O,W=np.vstack(P),np.vstack(T),np.array(O),np.vstack(W); dd,ii=cKDTree(P).query(C,k=6); u=np.column_stack([np.cos(A),np.sin(A)])
# among the nearby streets, the one the bay lines up with and lies along
al=np.abs((T[ii]*u[:,None]).sum(2)); v=C[:,None]-P[ii]; lat=v[:,:,0]*-T[ii][:,:,1]+v[:,:,1]*T[ii][:,:,0]; ln=np.abs((v*T[ii]).sum(2)); best=(np.abs(lat)+ln*.6+dd*.2).argmin(1); r=np.arange(len(C)); t=T[ii[r,best]]; o=O[ii[r,best]]; side=lat[r,best]; a=(t*u).sum(1); lon=np.abs(a)>.83; diag=(np.abs(a)>.35)&~lon
way=np.where(o==0,np.where(side<0,1,-1),o)         # two-way street: traffic keeps right
flip=(lon|diag)&(a*way<0)&(dd[:,0]<14); far=dd[:,0]>=14
deg=(PK[:,2]%1000+180*flip)%360; PK[:,2]=np.round(deg)%360+1000*fl; d['parking']=[int(x) for x in PK.ravel()]
s=np.column_stack([np.cos(np.radians(deg)),np.sin(np.radians(deg))]); left=((lon)&((s*t).sum(1)*way<0)&~far).sum()
json.dump(d,open(f,'w'),separators=(',',':'),ensure_ascii=False); print('parked',len(PK),'turned round',int(flip.sum()),'still against traffic',int(left),'one-way',int((o!=0).sum()),'too far from a street',int(far.sum()))
