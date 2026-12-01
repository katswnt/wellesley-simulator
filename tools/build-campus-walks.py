"""Rebuild campus walking updates from the two original OSM extracts and checked 2025 aerial traces.

python tools/build-campus-walks.py /tmp/wellesley-core.osm /tmp/wellesley-south.osm
Local horizontal coordinates in metres match tools/build-aerial.py. Widths of the
new footways are approximate, measured across unobstructed portions of the image.
"""
import argparse
import json
import math
from collections import defaultdict
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
# Trace only distinct surfaced walks. Keep shared junction coordinates equal.
# Ends meeting an existing walk between its vertices are projected onto its
# centreline when generating the database. Do not move the surveyed road.
TRACES = [
    ('alumnae-west', 'Alumnae Hall plaza', 3.3, 150, None,
     [[-338.0,-119.9],[-339.8,-124.4],[-343.6,-127.1],[-347.9,-132.2],[-350.2,-137.5],[-351.0,-143.4],[-350.9,-151.5],[-349.8,-156.7],[-347.5,-159.5],[-343.4,-161.0]]),
    ('alumnae-east', 'Alumnae Hall plaza', 3.3, None, 150,
     [[-343.4,-161.0],[-336.2,-161.1],[-331.4,-159.7],[-324.3,-155.5],[-318.2,-151.4],[-312.6,-145.9],[-308.3,-140.3],[-306.2,-135.9],[-306.0,-132.0],[-307.0,-127.3],[-309.8,-123.2]]),
    ('alumnae-north', 'Alumnae Hall plaza', 2.7, None, None,
     [[-343.4,-161.0],[-337.3,-163.1],[-332.0,-165.0],[-326.9,-166.1],[-321.5,-166.4],[-317.8,-165.4],[-316.6,-163.6],[-316.4,-160.6],[-315.9,-155.5],[-315.0,-150.5],[-314.2,-147.4],[-312.6,-145.9]]),
    ('chapel-west', 'Chapel forecourt', 2.8, 154, 111,
     [[56.4,184.4],[55.5,187.7],[54.5,192.2],[53.1,197.4],[51.9,201.2],[48.1,203.0],[44.3,204.7],[42.9,206.8]]),
    ('chapel-south', 'Chapel forecourt', 1.7, None, 111,
     [[51.9,201.2],[54.6,202.4],[55.7,203.7],[55.5,206.6],[54.5,210.6]]),
    ('science-north-loop', 'Science Center north approach', 2.1, 264, None,
     [[165.0,-100.3],[167.9,-103.8],[170.9,-107.8],[172.9,-112.3],[176.0,-116.3],[179.1,-118.2],[183.2,-118.8],[186.5,-118.0],[190.6,-115.9],[194.8,-112.5],[198.9,-110.2],[202.4,-109.3],[206.2,-109.8],[209.1,-111.2],[211.2,-113.1],[212.8,-116.4],[212.8,-121.8],[212.5,-126.1],[213.4,-130.9],[216.4,-135.0]]),
    ('science-north-terrace', 'Science Center north approach', 1.9, None, None,
     [[188.1,-106.1],[190.2,-110.3],[190.6,-115.9]]),
    ('flora-west', 'Botanic Gardens visitor approach', 2.1, None, None,
     [[250.3,-42.7],[254.0,-44.9],[258.3,-45.8],[263.1,-45.7],[267.0,-44.1],[271.3,-41.8],[275.8,-39.5],[280.2,-38.4],[284.7,-38.7],[286.4,-40.1],[287.8,-42.9],[289.2,-44.6],[291.4,-45.1],[293.3,-45.7],[295.9,-48.0],[298.3,-52.7],[299.7,-57.7],[300.4,-62.1],[299.9,-66.7],[298.6,-70.7],[300.0,-72.5],[304.4,-73.2],[308.6,-70.7]]),
    ('flora-entrance', 'Botanic Gardens visitor approach', 1.7, None, None,
     [[263.1,-45.7],[260.0,-43.7],[257.3,-40.2],[255.9,-36.6],[255.5,-33.3]]),
    ('quad-west', 'North quadrangle walk', 1.8, 99, None,
     [[-202.0,-250.0],[-202.6,-254.3],[-202.7,-264.1],[-203.4,-275.5],[-203.4,-278.3]]),
    ('quad-east', 'North quadrangle walk', 1.8, 104, None,
     [[-161.5,-250.8],[-161.5,-256.7],[-161.8,-268.9],[-162.2,-276.9],[-162.1,-279.3]]),
]
PAVED = {'asphalt','paved','concrete','paving_stones','sett','concrete:plates','brick'}


def source(paths,origin):
    lon,lat=origin
    nodes,ways={},{}
    for path in paths:
        root=ET.parse(path).getroot()
        nodes.update({n.get('id'):(round((float(n.get('lon'))-lon)*111320*math.cos(math.radians(lat)),1),round((lat-float(n.get('lat')))*111132,1)) for n in root.findall('node')})
        ways.update({w.get('id'):w for w in root.findall('way')})
    complete,segments={},defaultdict(list)
    for wid,w in ways.items():
        tags={t.get('k'):t.get('v') for t in w.findall('tag')}
        if 'highway' not in tags:continue
        pts=tuple(nodes[n.get('ref')] for n in w.findall('nd'))
        row=(int(wid),int(w.get('version')),tags)
        complete[pts]=row
        for a,b in zip(pts,pts[1:]):segments[a,b].append(row)
    return complete,segments


def snap(p,line):
    def projection(a,b):
        dx,dz=b[0]-a[0],b[1]-a[1]
        t=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz or 1)))
        return [round(a[0]+t*dx,1),round(a[1]+t*dz,1)]
    return min((projection(a,b) for a,b in zip(line,line[1:])),key=lambda q:math.dist(p,q))


def update(data,extracts):
    paths=data['paths']
    paths[:]=[p for p in paths if not p.get('aerialWalk')]
    complete,segments=source(extracts,data['origin'])
    for p in paths:
        pts=tuple(map(tuple,p['points']));row=complete.get(pts)
        if not row:
            for a,b in zip(pts,pts[1:]):
                candidates=[q for q in segments[a,b] if q[2]['highway']==p['kind']]
                if len(candidates)==1:row=candidates[0];break
        if not row:continue
        wid,ver,t=row
        p.pop('lampRoute',None)
        surface=t.get('surface')
        # A route tag establishes lighting on that way. Individual lamp
        # coordinates and fixture types are not recorded by the source.
        if t.get('lit')=='yes' and p['kind'] in {'footway','path','residential','service','unclassified'}:
            p.update(lampRoute='mapped',osmWay=wid,osmVersion=ver)
        elif t.get('lit')!='no' and t.get('access') not in {'private','no'} and t.get('foot') not in {'private','no'} and not t.get('service') in {'parking_aisle','driveway'}:
            if ((p['kind'] in ('footway','steps','path') and (surface in PAVED or (p['kind']=='footway' and not surface))) or p['name']=='College Road') and t.get('footway')!='crossing' and not p.get('bridge'):
                p['lampRoute']='model'
    for key,name,width,first,last,points in TRACES:
        pts=[p.copy() for p in points]
        for endpoint,parent in [(0,first),(-1,last)]:
            if parent is not None:
                q=snap(pts[endpoint],paths[parent]['points'])
                assert math.dist(q,pts[endpoint])<2.5,key
                pts[endpoint]=q
        paths.append(dict(name=name,kind='footway',width=width,points=pts,aerialWalk=key,lampRoute='model',surface='paved'))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('osm',nargs='+',type=Path)
    parser.add_argument('--map',default=ROOT/'dist/map-data.js',type=Path)
    options=parser.parse_args()
    prefix,raw=options.map.read_text().split('export const geo = ',1)
    data=json.loads(raw.strip().rstrip(';'))
    update(data,options.osm)
    options.map.write_text(prefix+'export const geo = '+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n')
    print('Path records:',len(data['paths']))
