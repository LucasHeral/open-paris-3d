"""Delivery bays and disabled bays of Paris, at their surveyed places -> data/livraisons.json: x, north, length (tenths of a metre), kind (0 periodic, 1 permanent, 2 disabled).
Source: Ville de Paris open data, « stationnement-voie-publique-emplacements » (ODbL). usage: livraisons.py export.json out.json"""
import json, sys, math
LON0, LAT0 = 2.2850, 48.8580; KX, KY = 111320 * math.cos(math.radians(LAT0)), 111200.0
K = {'ZL périodique': 0, 'ZL permanente': 1, 'GIG/GIC Standard': 2, 'GIG/GIC Elargie': 2}; out = []; n = [0, 0, 0]
for r in json.load(open(sys.argv[1])):
    k = K.get(r['regpar']); g = r['geo_shape']
    if k is None or r['typsta'] != 'Longitudinal' or r['signhor'] == 'Absente' or r['locsta'] in ('Trottoir', 'Terre plein') or not g: continue
    x, y = g['geometry']['coordinates']; l = r['lon'] or (5.6 if k == 2 else 10); u = max(1, round(l / 5.8)) if k == 2 else 1 if l <= 15 else round(l / 9); l = min(l, 40)
    out.append((round((x - LON0) * KX * 10), round((y - LAT0) * KY * 10), round(l * 10), k + 10 * u)); n[k] += 1
out.sort(); json.dump([v for o in out for v in o], open(sys.argv[2], 'w'), separators=(',', ':')); print(n, len(out))
