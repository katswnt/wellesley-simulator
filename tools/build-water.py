"""Annotate the downloadable campus map with documented crossings and water levels.

python tools/build-water.py --cache /tmp/wellesley-survey
Optional --osm accepts the original OSM map extracts. --points accepts the same
four-row local-coordinate NumPy point cloud as build-trees.py.
"""
import argparse
from importlib import import_module
import json
import math
from pathlib import Path
import xml.etree.ElementTree as XML

import numpy as np
from matplotlib.path import Path as Polygon

survey = import_module("build-trees")
OSM = "https://api.openstreetmap.org/api/0.6/map?bbox="
EXTENTS = ["-71.316,42.286,-71.294,42.300", "-71.316,42.281,-71.296,42.287"]


def bridge_ways(extracts, origin):
    lon0, lat0 = origin
    per_x = 111320 * math.cos(math.radians(lat0))
    nodes, ways = {}, {}
    for extract in extracts:
        root = XML.parse(extract).getroot()
        for node in root.findall("node"):
            nodes[node.get("id")] = (
                round((float(node.get("lon")) - lon0) * per_x, 1),
                round((lat0 - float(node.get("lat"))) * 111132, 1),
            )
        for way in root.findall("way"):
            tags = {tag.get("k"): tag.get("v") for tag in way.findall("tag")}
            if tags.get("bridge") not in (None, "no") and tags.get("highway"):
                ways[int(way.get("id"))] = (
                    int(way.get("version")), [nd.get("ref") for nd in way.findall("nd")]
                )
    return {
        tuple(nodes[n] for n in refs): (way_id, version)
        for way_id, (version, refs) in ways.items() if all(n in nodes for n in refs)
    }


def surface_height(samples):
    # Minimum coverage and vertical agreement keep isolated or ambiguous
    # classifications from becoming an elevation for an entire waterbody/deck.
    if samples.shape[1] < 20 or np.unique(np.floor(samples[:2].T / 2), axis=0).shape[0] < 4:
        return None
    low, median, high = np.percentile(samples[2], [10, 50, 90])
    if high - low <= 1:
        return round(float(median), 1)
    return None


def deck_samples(line, width, returns):
    points = returns[:2].T
    on_deck = np.zeros(len(points), dtype=bool)
    for a, b in zip(line, line[1:]):
        ab = b - a
        along = np.clip((points - a) @ ab / max(ab @ ab, 1e-10), 0, 1)
        delta = points - a - along[:, None] * ab
        on_deck |= np.sum(delta * delta, axis=1) <= (width / 2) ** 2
    return returns[:, on_deck]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--osm", type=Path, nargs="+")
    parser.add_argument("--points", type=Path)
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    _, geo = survey.read_map()
    extracts = args.osm or [
        survey.cache_file(args.cache, f"water-map-{i}.osm", OSM + box)
        for i, box in enumerate(EXTENTS)
    ]
    bridges = bridge_ways(extracts, geo["origin"])
    cloud = np.load(args.points, mmap_mode="r") if args.points else survey.ept_points(args.cache, geo["bounds"])
    water = cloud[:3, cloud[3] == 9]
    decks = cloud[:3, cloud[3] == 17]
    header, geo = survey.read_map()
    for lake in geo["water"]:
        lake.pop("surfaceElevation", None)
        lake.pop("surfaceSamples", None)
        samples = water[:, Polygon(lake["poly"]).contains_points(water[:2].T)]
        height = surface_height(samples)
        if height is not None:
            lake.update(surfaceElevation=height, surfaceSamples=samples.shape[1])
    for path in geo["paths"]:
        for field in ("bridge", "osmWay", "osmVersion", "deckElevation", "deckSamples"):
            path.pop(field, None)
        line = tuple(map(tuple, path["points"]))
        found = bridges.get(line)
        if not found:
            continue
        path.update(bridge=True, osmWay=found[0], osmVersion=found[1])
        samples = deck_samples(np.array(line), path["width"], decks)
        height = surface_height(samples)
        if height is not None:
            path.update(deckElevation=height, deckSamples=samples.shape[1])
    output = survey.MODULE.with_suffix(".water.tmp")
    output.write_text(header + survey.EXPORT + json.dumps(geo, separators=(",", ":"), ensure_ascii=False) + ";\n")
    output.replace(survey.MODULE)
    print(sum("surfaceElevation" in w for w in geo["water"]), "measured water surfaces;",
          sum(p.get("bridge", False) for p in geo["paths"]), "bridges;",
          sum("deckElevation" in p for p in geo["paths"]), "measured decks")


if __name__ == "__main__":
    main()
