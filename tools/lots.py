"""One window per arrondissement still to be built: python3 lots.py todo.json DIR ; todo.json: {arrondissement: [tile of the city, ...]}."""
import json, sys, os
todo=json.load(open(sys.argv[1])); OUT=sys.argv[2]; G=-4720; NX,NY=71,38
LOTS=dict(a11=[11],a12=[12],a13=[13],a14=[14,5,6],a15=[15],a10=[10,9],a18=[18],a17=[17],a19=[19],a20=[20])
for name,ars in LOTS.items():
    T=[k for a in ars for k in todo.get(str(a),[])]; I=[k%NX for k in T]; J=[k//NX for k in T]
    i0,i1,j0,j1=max(0,min(I)-3),min(NX,max(I)+4),max(0,min(J)-3),min(NY,max(J)+4); nx,ny=i1-i0,j1-j0; os.makedirs(f'{OUT}/{name}',exist_ok=True)
    json.dump(dict(x0=G+i0*260,y0=G+j0*260,nx=nx,ny=ny,only=[k%NX-i0+nx*(k//NX-j0) for k in T]),open(f'{OUT}/{name}/zone.json','w'))
    print(name,len(T),'tiles, window',nx,'x',ny)
