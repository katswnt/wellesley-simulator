"""Intersect public way centerlines against the game's footprints, with courtyard holes.

Usage: python3 tools/audit-campus-passages.py core.osm south.osm [--json report.json]
Requires Python GDAL/OGR with GEOS, plus Node for the project's ES module data.
This is a read-only audit; --json writes the requested report.
"""
import argparse
from collections import defaultdict
from itertools import pairwise
import json
import math
from pathlib import Path
import subprocess
from xml.etree import ElementTree

from osgeo import gdal, ogr

ROOT = Path(__file__).resolve().parents[1]
HIGHWAYS = {'footway', 'service', 'path', 'track', 'pedestrian', 'steps',
            'cycleway', 'corridor', 'residential', 'unclassified'}
RESTRICTED = {'private', 'no', 'customers', 'delivery', 'agricultural', 'forestry'}


def polygon(rings):
    result = ogr.Geometry(ogr.wkbPolygon)
    for points in rings:
        ring = ogr.Geometry(ogr.wkbLinearRing)
        for x, z in points:
            ring.AddPoint_2D(x, z)
        ring.CloseRings()
        result.AddGeometry(ring)
    return result if result.IsValid() else result.Buffer(0)


def line(points):
    result = ogr.Geometry(ogr.wkbLineString)
    for x, z in points:
        result.AddPoint_2D(x, z)
    return result


def segments(geom):
    if geom.GetGeometryName() == 'LINESTRING':
        if geom.Length() > .04:
            yield [[round(v, 2) for v in geom.GetPoint(i)[:2]] for i in range(geom.GetPointCount())]
    else:
        for i in range(geom.GetGeometryCount()):
            yield from segments(geom.GetGeometryRef(i))


def eligible(tags):
    return (tags.get('highway') in HIGHWAYS and tags.get('area') != 'yes'
            and tags.get('foot') not in {'no', 'private'} and tags.get('indoor') != 'yes'
            and (tags.get('access') not in RESTRICTED or tags.get('foot') in {'yes', 'permissive', 'designated'}))


def extract_ways(files, origin):
    x_scale = 111320 * math.cos(math.radians(origin[1]))
    ways, nodes = {}, {}
    for name in files:
        root = ElementTree.parse(name).getroot()
        for node in root.findall('node'):
            nodes[node.get('id')] = [round((float(node.get('lon')) - origin[0]) * x_scale, 2),
                                     round((origin[1] - float(node.get('lat'))) * 111132, 2)]
        for way in root.findall('way'):
            tags = {record.get('k'): record.get('v') for record in way.findall('tag')}
            if 'highway' in tags:
                ways[way.get('id')] = tags, [n.get('ref') for n in way.findall('nd')]
    return len(ways), [(identifier, tags, [nodes[n] for n in refs]) for identifier, (tags, refs)
                       in ways.items() if eligible(tags)]


def audit(rows, campus, buildings):
    result = {'eligible_on_campus': 0, 'tagged': [], 'intersections': []}
    for identifier, tags, points in rows:
        way = line(points)
        in_campus = way.Intersects(campus)
        result['eligible_on_campus'] += int(in_campus)
        covered = any(tags.get(key) not in {None, 'false', 'no'} for key in ('tunnel', 'covered'))
        if in_campus and covered:
            result['tagged'].append({'id': identifier, 'tags': tags, 'points': points})
        lo_x, hi_x, lo_z, hi_z = way.GetEnvelope()
        for i, name, area, (ax, bx, az, bz) in buildings:
            if ax > hi_x or bx < lo_x or az > hi_z or bz < lo_z or not area.Intersects(way):
                continue
            spans = list(segments(area.Intersection(way)))
            if spans:
                lengths = [round(sum(math.dist(a, b) for a, b in pairwise(span)), 2) for span in spans]
                result['intersections'].append(dict(footprint=i, name=name, id=identifier, tags=tags,
                                                   covered=covered, lengths=lengths, segments=spans))
    result['intersections'].sort(key=lambda r: (r['footprint'], str(r['id'])))
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('osm', nargs='+', help='public OpenStreetMap XML map extracts')
    parser.add_argument('--json', type=Path)
    args = parser.parse_args()
    # Degenerate polygons can be repaired by GEOS, as in the source import.
    gdal.PushErrorHandler('CPLQuietErrorHandler')
    loader = """import {geo} from './dist/map-data.js';import {roomBuildings} from './dist/room-buildings.js';
      import {artsApproaches} from './dist/arts-campus-walk.js';
      console.log(JSON.stringify({origin:geo.origin,campus:geo.campus,buildings:geo.buildings.map(({name,poly,holes})=>({name,poly,holes})),
        directory:roomBuildings.map(({name,footprint})=>[footprint,name]),paths:geo.paths,arts:artsApproaches}));"""
    geo = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', loader], cwd=ROOT))
    campus, registered = polygon([geo['campus']]), defaultdict(list)
    for index, name in geo['directory']:
        registered[index].append(name)
    buildings = []
    for i, item in enumerate(geo['buildings']):
        area = polygon([item['poly'], *(item.get('holes') or [])])
        if i in registered or campus.Contains(area.Centroid()):
            buildings.append((i, item.get('name') or ' / '.join(registered[i]), area, area.GetEnvelope()))
    count, raw = extract_ways(args.osm, geo['origin'])
    mapped = []
    for label, paths in [('geo.paths', geo['paths']), ('artsApproaches', geo['arts'])]:
        for i, path in enumerate(paths):
            tags = {k: path[k] for k in ('access', 'covered', 'tunnel', 'area', 'foot', 'indoor') if k in path}
            tags['highway'] = path['kind']
            if eligible(tags):
                mapped.append((f'{label}[{i}]', tags, path['points']))
    report = {'osm_highways': count, 'total_footprints': len(geo['buildings']), 'college_footprints': len(buildings),
              'osm': audit(raw, campus, buildings), 'game': audit(mapped, campus, buildings)}
    print(f"{count} OSM highways available. {len(buildings)} campus/directory footprints out of {len(geo['buildings'])}.")
    for title in ['osm', 'game']:
        result = report[title]
        print(f"{title}: {result['eligible_on_campus']} eligible lines on campus, {len(result['tagged'])} covered; "
              f"{len(result['intersections'])} line/footprint intersections")
        for row in result['intersections']:
            print(f"  {row['footprint']} {row['name'] or '(unnamed)'}, {row['id']} "
                  f"{row['tags']['highway']}: " + ', '.join(str(d) + ' m' for d in row['lengths']))
    if args.json:
        args.json.write_text(json.dumps(report, indent=2) + '\n')


if __name__ == '__main__':
    main()
