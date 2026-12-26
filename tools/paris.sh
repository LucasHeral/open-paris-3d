#!/bin/bash
# One more window of the city, with the same chain as the first map. SRC: folder of the window, holding ov/ (Overture), od/ and od2/ (Ville de Paris),
# dem/, mnt.npy, mnh.npy, ign_rgb.npy, ign_irc.npy cut on it, and zone.json {x0, y0, nx, ny, only: tiles kept}. x0 and y0 fall on the 260 m grid.
# When every window is done: ZONES=dir1/data,dir2/data python3 paris_pack.py
PY=${PY:-python3}; read Z O < <($PY -c "import json;z=json.load(open('$SRC/zone.json'));print(*(','.join(map(str,v)) for v in([z[k] for k in('x0','y0','nx','ny')],z['only'])))")
export ZONE=$Z ONLY=$O DATA=$SRC/data; mkdir -p $DATA; cp $SRC/zone.json $DATA/; $PY city.py && $PY shops.py && $PY parking.py
