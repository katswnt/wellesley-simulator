"""Rebuild the locally observed campus-entrance crossings from OSM XML extracts.

python tools/build-fixtures.py /tmp/wellesley-core.osm /tmp/wellesley-south.osm
The geometry parameters below were read from the MassGIS spring 2025 photograph
with the crosswalk way as the longitudinal axis. Units are metres. Positive
lateral offsets turn clockwise in the east/south frame.
"""
import argparse
import json
import math
from pathlib import Path
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
# node, footway, carriageway, start, end, lateral offset, width, first rung,
# last rung and count. The two endpoints of a rung are linked by a straight bar.
READINGS = [
    (11097302225,43840552,907770511, -5.1,7.1, .03,3.1, -3.30,6.45,9),
    (11097305657,1195633326,9335246, -5.1,7.6, -.56,2.50, 0,0,0),
    (5689679409,501765342,1569476124, -5.20,3.55, .15,2.42, -4.82,2.50,9),
    (5689686451,501766919,9335487, -6.55,7.10, -.03,2.45, -5.30,5.75,13),
    (2593326346,1042544247,9335203, -5.25,5.10, -.40,2.55, -4.46,3.88,10),
    (2593326410,1042544249,9335203, -5.85,5.70, .01,2.95, 0,0,0),
]


def xy(node):
    return ((float(node.get('lon'))+71.3055)*111320*math.cos(math.radians(42.2932)),
            (42.2932-float(node.get('lat')))*111132)


def tags(element):
    return {t.get('k'):t.get('v') for t in element.findall('tag')}


def records(paths):
    nodes, ways = {}, {}
    for path in paths:
        doc = ElementTree.parse(path)
        for typ, table in [('way', ways), ('node', nodes)]:
            for row in doc.findall(typ):
                table[int(row.get('id'))] = row
    result = []
    for node, foot, road, *profile in READINGS:
        n, f, r = nodes[node], ways[foot], ways[road]
        members = [int(nd.get('ref')) for nd in f.findall('nd')]
        idx = members.index(node)
        if not 0 < idx < len(members)-1 or node not in [int(nd.get('ref')) for nd in r.findall('nd')]:
            raise ValueError(f'Crossing {node} no longer joins the verified footway and carriageway')
        evidence = [tags(n),tags(f)]
        if not any(t.get('crossing:markings') in ('yes','lines','zebra','ladder') or
                   t.get('crossing') in ('marked','zebra') for t in evidence):
            raise ValueError(f'No positive marking evidence at {node}')
        if any(t.get('crossing:markings')=='no' for t in evidence):
            raise ValueError(f'Conflicting marking evidence at {node}')
        if tags(f).get('highway')!='footway' or tags(r).get('highway') not in ('primary','service'):
            raise ValueError(f'Changed approach at {node}')
        a,b = xy(nodes[members[idx-1]]),xy(nodes[members[idx+1]])
        dx,dz = b[0]-a[0],b[1]-a[1]
        norm = math.hypot(dx,dz)
        result.append([node,foot,road,*[round(v,2) for v in xy(n)],round(dx/norm,5),round(dz/norm,5),*profile])
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('extracts',type=Path,nargs='+')
    parser.add_argument('--output',type=Path,default=ROOT/'dist/fixture-data.js')
    args = parser.parse_args()
    rows = records(args.extracts)
    args.output.write_text('// OSM node, footway, road, x, z, unit x/z, start/end, transverse offset,\n'
        '// width, first/last transverse bar and count. See DATA-SOURCES.md.\n'
        'export const crossings=[\n'+''.join('  '+json.dumps(row,separators=(',',':'))+',\n' for row in rows)+'];\n'
        '// Two driveway mouths. 2025 curb transects (offset, left, right); last ends join the modeled drive.\n'
        'export const drivewayAprons={\n'
        '  11097302225:[[-3,-9.0,11.5],[-1.5,-5.4,8.0],[1.6,-3.5,4.7],[4,-3.45,3.65],[8,-3.3,2.6],[15,-3.38,1.12]],\n'
        '  5689686451:[[-3,-10.3,10.2],[-1.3,-6.5,7.1],[1.25,-5.45,5.0],[3.4,-5.25,4.4],[7,-5.0,4.3],[15,-2.56,1.94]]\n'
        '};\n'
        '// Shafer Hall west entrance, Wellesley College Campus Map "Bike 5".\n'
        'export const shaferRack=[-151.5,-211.1];\n')
