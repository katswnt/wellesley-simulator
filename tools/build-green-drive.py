"""Restore the Green Hall drives from the original OSM extracts.

Use the same extracts as build-campus-walks.py. Widths are approximate visible
pavements from the spring 2025 MassGIS image; the covered portions are fitted
to their adjoining approaches. Preserve the bends and all shared building nodes.
"""
import argparse
import json
from pathlib import Path
import runpy

ROOT = Path(__file__).resolve().parents[1]
source = runpy.run_path(str(ROOT / 'tools/build-campus-walks.py'))['source']
# The three longer approaches extend well beyond the courtyard. Keep their
# existing widths and styling outside the portion checked in the orthophoto.
WIDTHS = {9335489: None, 9335491: None, 43317004: None,
          1094391474: 4.25, 1232826379: 1.8, 1232826380: 4.6,
          1232826381: 5.1, 1232826382: 3.9, 1232826383: 4.1,
          1232826384: 3.6, 1232826385: 3.95}


def update(data, extracts):
    complete, segments = source(extracts, data['origin'])
    matched = set()
    for path in data['paths']:
        points = tuple(map(tuple, path['points']))
        row = complete.get(points)
        if not row:
            candidates = {
                (r[0], r[1]) for a, b in zip(points, points[1:])
                for r in segments[a, b] if r[0] in WIDTHS
            }
            if len(candidates) == 1:
                wid, version = candidates.pop()
                row = next(r for r in complete.values() if r[:2] == (wid, version))
        if not row or row[0] not in WIDTHS:
            continue
        wid, version, tags = row
        assert wid not in matched and tags['highway'] == path['kind'], wid
        matched.add(wid)
        path.update(osmWay=wid, osmVersion=version)
        if WIDTHS[wid] is not None:
            path.update(greenDrive=True, width=WIDTHS[wid], surface=tags.get('surface', 'paved'))
        if tags.get('tunnel') == 'building_passage':
            path['tunnel'] = 'building_passage'
    assert matched == set(WIDTHS), set(WIDTHS) - matched


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('osm', nargs='+', type=Path)
    parser.add_argument('--map', type=Path, default=ROOT / 'dist/map-data.js')
    args = parser.parse_args()
    prefix, raw = args.map.read_text().split('export const geo = ', 1)
    data = json.loads(raw.strip().rstrip(';'))
    update(data, args.osm)
    args.map.write_text(prefix + 'export const geo = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('Restored eleven connected approaches and drive sections, including four covered ways.')
